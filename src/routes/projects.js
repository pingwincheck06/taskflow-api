const express = require('express')
const { Op } = require('sequelize')
const { Project, Task, User } = require('../models')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

router.get('/', authenticate, async (req, res, next) => {
	try {
		const page = Math.max(parseInt(req.query.page) || 1, 1)
		const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100)
		const where = {}
		if (req.query.status) where.status = req.query.status
		if (req.query.search) where.title = { [Op.like]: `%${req.query.search}%` }
		if (req.user.role !== 'admin') where.ownerId = req.user.id
		const result = await Project.findAndCountAll({
			where,
			include: [
				{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
			],
			order: [['createdAt', 'DESC']],
			limit,
			offset: (page - 1) * limit,
		})
		res.json({
			data: result.rows,
			pagination: {
				page,
				limit,
				total: result.count,
				pages: Math.ceil(result.count / limit),
			},
		})
	} catch (error) {
		next(error)
	}
})

router.post('/', authenticate, async (req, res, next) => {
	try {
		const { title, description, status } = req.body
		if (!title) return res.status(400).json({ message: 'title обязателен' })
		const project = await Project.create({
			title,
			description,
			status,
			ownerId: req.user.id,
		})
		res.status(201).json(project)
	} catch (error) {
		next(error)
	}
})

router.get('/:id', authenticate, async (req, res, next) => {
	try {
		const project = await Project.findByPk(req.params.id, {
			include: [
				{ model: Task, as: 'tasks' },
				{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
			],
		})
		if (!project) return res.status(404).json({ message: 'Проект не найден' })
		if (req.user.role !== 'admin' && project.ownerId !== req.user.id)
			return res.status(403).json({ message: 'Нет доступа к проекту' })
		res.json(project)
	} catch (error) {
		next(error)
	}
})

router.put('/:id', authenticate, async (req, res, next) => {
	try {
		const project = await Project.findByPk(req.params.id)
		if (!project) return res.status(404).json({ message: 'Проект не найден' })
		if (req.user.role !== 'admin' && project.ownerId !== req.user.id)
			return res
				.status(403)
				.json({ message: 'Можно изменять только свои проекты' })
		await project.update({
			title: req.body.title ?? project.title,
			description: req.body.description ?? project.description,
			status: req.body.status ?? project.status,
		})
		res.json(project)
	} catch (error) {
		next(error)
	}
})

router.delete('/:id', authenticate, async (req, res, next) => {
	try {
		const project = await Project.findByPk(req.params.id)
		if (!project) return res.status(404).json({ message: 'Проект не найден' })
		if (req.user.role !== 'admin' && project.ownerId !== req.user.id)
			return res
				.status(403)
				.json({ message: 'Можно удалять только свои проекты' })
		await project.destroy()
		res.status(204).send()
	} catch (error) {
		next(error)
	}
})

module.exports = router
