const request = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../src/app')
const { sequelize, User, Project, Task, Comment } = require('../src/models')

let user, admin, userToken, adminToken, project, task

beforeAll(async () => {
	await sequelize.sync({ force: true })
	user = await User.create({
		name: 'Тестовый юзер',
		email: 'user@test.com',
		password: await bcrypt.hash('password123', 10),
		role: 'user',
	})
	admin = await User.create({
		name: 'Админ',
		email: 'admin@test.com',
		password: await bcrypt.hash('password123', 10),
		role: 'admin',
	})

	const userLogin = await request(app)
		.post('/api/auth/login')
		.send({ email: 'user@test.com', password: 'password123' })
	const adminLogin = await request(app)
		.post('/api/auth/login')
		.send({ email: 'admin@test.com', password: 'password123' })
	userToken = userLogin.body.accessToken
	adminToken = adminLogin.body.accessToken
})

afterAll(async () => {
	await sequelize.close()
})

beforeEach(async () => {
	await Comment.destroy({ where: {}, force: true })
	await Task.destroy({ where: {}, force: true })
	await Project.destroy({ where: {}, force: true })
	project = await Project.create({
		title: 'Проект теста',
		description: 'Описание',
		status: 'active',
		ownerId: user.id,
	})
	task = await Task.create({
		title: 'Первая задача',
		status: 'todo',
		priority: 'high',
		projectId: project.id,
		assigneeId: user.id,
	})
})

test('Регистрация создаёт пользователя с ролью user', async () => {
	const res = await request(app)
		.post('/api/auth/register')
		.send({ name: 'Новый', email: 'new@test.com', password: '123456' })
	expect(res.statusCode).toBe(201)
	expect(res.body.user.role).toBe('user')
	expect(res.body.accessToken).toBeTruthy()
	expect(res.body.refreshToken).toBeTruthy()
})

test('Регистрация отклоняет уже существующий email', async () => {
	const res = await request(app)
		.post('/api/auth/register')
		.send({ name: 'Дубликат', email: 'user@test.com', password: '123456' })
	expect(res.statusCode).toBe(409)
})

test('Логин выдаёт access и refresh токены', async () => {
	const res = await request(app)
		.post('/api/auth/login')
		.send({ email: 'user@test.com', password: 'password123' })
	expect(res.statusCode).toBe(200)
	expect(res.body.accessToken).toBeTruthy()
	expect(res.body.refreshToken).toBeTruthy()
})

test('Логин отклоняет неверный пароль', async () => {
	const res = await request(app)
		.post('/api/auth/login')
		.send({ email: 'user@test.com', password: 'wrong' })
	expect(res.statusCode).toBe(401)
})

test('Список проектов защищён аутентификацией', async () => {
	const res = await request(app).get('/api/projects')
	expect(res.statusCode).toBe(401)
})

test('Пользователь создаёт проект и получает его', async () => {
	const created = await request(app)
		.post('/api/projects')
		.set('Authorization', `Bearer ${userToken}`)
		.send({ title: 'Новый проект', status: 'planned' })
	expect(created.statusCode).toBe(201)
	const fetched = await request(app)
		.get(`/api/projects/${created.body.id}`)
		.set('Authorization', `Bearer ${userToken}`)
	expect(fetched.statusCode).toBe(200)
	expect(fetched.body.title).toBe('Новый проект')
})

test('Пользователь обновляет и удаляет свой проект', async () => {
	const updated = await request(app)
		.put(`/api/projects/${project.id}`)
		.set('Authorization', `Bearer ${userToken}`)
		.send({ title: 'Обновлено', status: 'completed' })
	expect(updated.statusCode).toBe(200)
	expect(updated.body.title).toBe('Обновлено')
	const deleted = await request(app)
		.delete(`/api/projects/${project.id}`)
		.set('Authorization', `Bearer ${userToken}`)
	expect(deleted.statusCode).toBe(204)
})

test('Пользователь не может изменить чужой проект', async () => {
	const foreign = await Project.create({
		title: 'Чужой проект',
		ownerId: admin.id,
	})
	const res = await request(app)
		.put(`/api/projects/${foreign.id}`)
		.set('Authorization', `Bearer ${userToken}`)
		.send({ title: 'Попытка' })
	expect(res.statusCode).toBe(403)
})

test('Администратор может удалить чужой проект', async () => {
	const foreign = await Project.create({
		title: 'Проект для админа',
		ownerId: user.id,
	})
	const res = await request(app)
		.delete(`/api/projects/${foreign.id}`)
		.set('Authorization', `Bearer ${adminToken}`)
	expect(res.statusCode).toBe(204)
})

test('CRUD задачи с аутентификацией проходит для владельца', async () => {
	const created = await request(app)
		.post('/api/tasks')
		.set('Authorization', `Bearer ${userToken}`)
		.send({
			title: 'Новая задача',
			projectId: project.id,
			status: 'todo',
			priority: 'medium',
		})
	expect(created.statusCode).toBe(201)
	const updated = await request(app)
		.put(`/api/tasks/${created.body.id}`)
		.set('Authorization', `Bearer ${userToken}`)
		.send({ status: 'done' })
	expect(updated.statusCode).toBe(200)
	expect(updated.body.status).toBe('done')
	const deleted = await request(app)
		.delete(`/api/tasks/${created.body.id}`)
		.set('Authorization', `Bearer ${userToken}`)
	expect(deleted.statusCode).toBe(204)
})

test('Списки проектов поддерживают фильтрацию и пагинацию', async () => {
	const res = await request(app)
		.get('/api/projects?page=1&limit=5&status=active&search=тест')
		.set('Authorization', `Bearer ${userToken}`)
	expect(res.statusCode).toBe(200)
	expect(res.body.pagination.limit).toBe(5)
	expect(Array.isArray(res.body.data)).toBe(true)
})

test('Refresh-токен обновляет пару токенов', async () => {
	const login = await request(app)
		.post('/api/auth/login')
		.send({ email: 'user@test.com', password: 'password123' })
	const res = await request(app)
		.post('/api/auth/refresh')
		.send({ refreshToken: login.body.refreshToken })
	expect(res.statusCode).toBe(200)
	expect(res.body.accessToken).toBeTruthy()
	expect(res.body.refreshToken).toBeTruthy()
})
