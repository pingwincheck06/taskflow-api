require('dotenv').config()
const bcrypt = require('bcryptjs')
const { sequelize, User, Project, Task, Comment } = require('./models')

async function seed() {
	await sequelize.sync({ force: true })
	const password = await bcrypt.hash('admin123', 10)
	const admin = await User.create({
		name: 'Администратор',
		email: 'admin@example.com',
		password,
		role: 'admin',
	})
	const user = await User.create({
		name: 'Иван Иванов',
		email: 'user@example.com',
		password: await bcrypt.hash('user123', 10),
		role: 'user',
	})
	const project = await Project.create({
		title: 'Переезд сайта',
		description: 'Задачи миграции',
		status: 'active',
		ownerId: admin.id,
	})
	const task = await Task.create({
		title: 'Настроить API',
		description: 'Подготовить REST API',
		status: 'in_progress',
		priority: 'high',
		projectId: project.id,
		assigneeId: user.id,
	})
	await Comment.create({
		text: 'Начинаю работу',
		taskId: task.id,
		authorId: user.id,
	})
	console.log('Тестовые данные добавлены')
	await sequelize.close()
}
seed().catch(error => {
	console.error(error)
	process.exit(1)
})
