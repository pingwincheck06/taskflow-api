const express = require('express')
const { Comment, Task, Project } = require('../models')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

router.get('/', authenticate, async (req, res, next) => {
	try {
		const page = Math.max(parseInt(req.query.page) || 1, 1)
		const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100)
		const where = req.query.taskId ? { taskId: req.query.taskId } : {}
		const result = await Comment.findAndCountAll({
			where,
			include: ['author'],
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
		if (!req.body.text || !req.body.taskId)
			return res.status(400).json({ message: 'text и taskId обязательны' })
		const task = await Task.findByPk(req.body.taskId, {
			include: [{ model: Project, as: 'project' }],
		})
		if (!task) return res.status(404).json({ message: 'Задача не найдена' })
		if (req.user.role !== 'admin' && task.project.ownerId !== req.user.id)
			return res.status(403).json({ message: 'Нет доступа к задаче' })
		const comment = await Comment.create({
			text: req.body.text,
			taskId: task.id,
			authorId: req.user.id,
		})
		res.status(201).json(comment)
	} catch (error) {
		next(error)
	}
})

router.put('/:id', authenticate, async (req, res, next) => {
	try {
		const comment = await Comment.findByPk(req.params.id)
		if (!comment)
			return res.status(404).json({ message: 'Комментарий не найден' })
		if (req.user.role !== 'admin' && comment.authorId !== req.user.id)
			return res
				.status(403)
				.json({ message: 'Можно изменять только свои комментарии' })
		await comment.update({ text: req.body.text ?? comment.text })
		res.json(comment)
	} catch (error) {
		next(error)
	}
})

router.delete('/:id', authenticate, async (req, res, next) => {
	try {
		const comment = await Comment.findByPk(req.params.id)
		if (!comment)
			return res.status(404).json({ message: 'Комментарий не найден' })
		if (req.user.role !== 'admin' && comment.authorId !== req.user.id)
			return res
				.status(403)
				.json({ message: 'Можно удалять только свои комментарии' })
		await comment.destroy()
		res.status(204).send()
	} catch (error) {
		next(error)
	}
})

module.exports = router
