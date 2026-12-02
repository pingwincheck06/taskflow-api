const express = require('express')
const { Op } = require('sequelize')
const { Task, Project, User, Comment } = require('../models')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

async function getOwnedProject(req, projectId) {
	const project = await Project.findByPk(projectId)
	if (!project) return null
	if (req.user.role !== 'admin' && project.ownerId !== req.user.id) return false
	return project
}

router.get('/', authenticate, async (req, res, next) => {
	try {
		const page = Math.max(parseInt(req.query.page) || 1, 1)
		const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100)
		const where = {}
		if (req.query.status) where.status = req.query.status
		if (req.query.priority) where.priority = req.query.priority
		if (req.query.projectId) where.projectId = req.query.projectId
		if (req.query.search) where.title = { [Op.like]: `%${req.query.search}%` }

		const include = [
			{ model: Project, as: 'project', attributes: ['id', 'title', 'ownerId'] },
			{ model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
		]
		if (req.user.role !== 'admin') {
			include[0].where = { ownerId: req.user.id }
		}

		const result = await Task.findAndCountAll({
			where,
			include,
			order: [['createdAt', 'DESC']],
			limit,
			offset: (page - 1) * limit,
			distinct: true,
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
		const { title, description, status, priority, projectId, assigneeId } =
			req.body
		if (!title || !projectId)
			return res.status(400).json({ message: 'title и projectId обязательны' })
		const project = await getOwnedProject(req, projectId)
		if (project === null)
			return res.status(404).json({ message: 'Проект не найден' })
		if (project === false)
			return res.status(403).json({ message: 'Нет доступа к проекту' })
		const task = await Task.create({
			title,
			description,
			status,
			priority,
			projectId,
			assigneeId: assigneeId || null,
		})
		res.status(201).json(task)
	} catch (error) {
		next(error)
	}
})

router.get('/:id', authenticate, async (req, res, next) => {
	try {
		const task = await Task.findByPk(req.params.id, {
			include: [
				{ model: Project, as: 'project' },
				{ model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
				{ model: Comment, as: 'comments' },
			],
		})
		if (!task) return res.status(404).json({ message: 'Задача не найдена' })
		if (req.user.role !== 'admin' && task.project.ownerId !== req.user.id)
			return res.status(403).json({ message: 'Нет доступа к задаче' })
		res.json(task)
	} catch (error) {
		next(error)
	}
})

router.put('/:id', authenticate, async (req, res, next) => {
	try {
		const task = await Task.findByPk(req.params.id, {
			include: [{ model: Project, as: 'project' }],
		})
		if (!task) return res.status(404).json({ message: 'Задача не найдена' })
		if (req.user.role !== 'admin' && task.project.ownerId !== req.user.id)
			return res
				.status(403)
				.json({ message: 'Можно изменять только свои задачи' })
		await task.update({
			title: req.body.title ?? task.title,
			description: req.body.description ?? task.description,
			status: req.body.status ?? task.status,
			priority: req.body.priority ?? task.priority,
			assigneeId: req.body.assigneeId ?? task.assigneeId,
		})
		res.json(task)
	} catch (error) {
		next(error)
	}
})

router.delete('/:id', authenticate, async (req, res, next) => {
	try {
		const task = await Task.findByPk(req.params.id, {
			include: [{ model: Project, as: 'project' }],
		})
		if (!task) return res.status(404).json({ message: 'Задача не найдена' })
		if (req.user.role !== 'admin' && task.project.ownerId !== req.user.id)
			return res
				.status(403)
				.json({ message: 'Можно удалять только свои задачи' })
		await task.destroy()
		res.status(204).send()
	} catch (error) {
		next(error)
	}
})

module.exports = router
