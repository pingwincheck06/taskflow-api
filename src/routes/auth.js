const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { User } = require('../models')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

function signTokens(user) {
	const accessToken = jwt.sign(
		{ id: user.id, role: user.role },
		process.env.JWT_ACCESS_SECRET,
		{ expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' },
	)
	const refreshToken = jwt.sign(
		{ id: user.id },
		process.env.JWT_REFRESH_SECRET,
		{ expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' },
	)
	return { accessToken, refreshToken }
}

router.post('/register', async (req, res, next) => {
	try {
		const { name, email, password } = req.body
		if (!name || !email || !password || password.length < 6)
			return res.status(400).json({
				message: 'Имя, email и пароль (минимум 6 символов) обязательны',
			})
		if (await User.findOne({ where: { email } }))
			return res.status(409).json({ message: 'Пользователь уже существует' })
		const user = await User.create({
			name,
			email,
			password: await bcrypt.hash(password, 10),
		})
		const tokens = signTokens(user)
		await user.update({ refreshToken: tokens.refreshToken })
		res
			.status(201)
			.json({ user: { id: user.id, name, email, role: user.role }, ...tokens })
	} catch (error) {
		next(error)
	}
})

router.post('/login', async (req, res, next) => {
	try {
		const { email, password } = req.body
		const user = await User.findOne({ where: { email } })
		if (!user || !(await bcrypt.compare(password || '', user.password)))
			return res.status(401).json({ message: 'Неверный email или пароль' })
		const tokens = signTokens(user)
		await user.update({ refreshToken: tokens.refreshToken })
		res.json({
			user: {
				id: user.id,
				name: user.name,
				email: user.email,
				role: user.role,
			},
			...tokens,
		})
	} catch (error) {
		next(error)
	}
})

router.post('/refresh', async (req, res, next) => {
	try {
		const payload = jwt.verify(
			req.body.refreshToken,
			process.env.JWT_REFRESH_SECRET,
		)
		const user = await User.findOne({
			where: { id: payload.id, refreshToken: req.body.refreshToken },
		})
		if (!user)
			return res.status(401).json({ message: 'Недействительный refresh-токен' })
		const tokens = signTokens(user)
		await user.update({ refreshToken: tokens.refreshToken })
		res.json(tokens)
	} catch (error) {
		res.status(401).json({ message: 'Недействительный refresh-токен' })
	}
})

router.post('/logout', authenticate, async (req, res) => {
	await req.user.update({ refreshToken: null })
	res.json({ message: 'Вы вышли из системы' })
})

router.get('/me', authenticate, (req, res) =>
	res.json({
		id: req.user.id,
		name: req.user.name,
		email: req.user.email,
		role: req.user.role,
	}),
)

module.exports = router
