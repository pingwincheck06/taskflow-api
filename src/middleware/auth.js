const jwt = require('jsonwebtoken')
const { User } = require('../models')

async function authenticate(req, res, next) {
	const header = req.headers.authorization
	if (!header?.startsWith('Bearer '))
		return res.status(401).json({ message: 'Требуется access-токен' })

	try {
		const payload = jwt.verify(header.slice(7), process.env.JWT_ACCESS_SECRET)
		const user = await User.findByPk(payload.id)
		if (!user)
			return res.status(401).json({ message: 'Пользователь не найден' })
		req.user = user
		next()
	} catch (error) {
		return res
			.status(401)
			.json({ message: 'Недействительный или просроченный access-токен' })
	}
}

function authorize(...roles) {
	return (req, res, next) => {
		if (!roles.includes(req.user.role))
			return res.status(403).json({ message: 'Недостаточно прав' })
		next()
	}
}

module.exports = { authenticate, authorize }
