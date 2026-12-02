require('dotenv').config()
const express = require('express')
const cors = require('cors')
const swaggerUi = require('swagger-ui-express')
const swaggerDocument = require('./swagger-config')

const authRoutes = require('./routes/auth')
const projectRoutes = require('./routes/projects')
const taskRoutes = require('./routes/tasks')
const commentRoutes = require('./routes/comments')

const app = express()
app.use(cors())
app.use(express.json())
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument))

app.get('/api', (req, res) =>
	res.json({ name: 'TaskFlow API', status: 'ok', docs: '/api/docs' }),
)
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/comments', commentRoutes)

app.use((req, res) => res.status(404).json({ message: 'Маршрут не найден' }))
app.use((err, req, res, next) => {
	console.error(err)
	res
		.status(err.status || 500)
		.json({ message: err.message || 'Внутренняя ошибка сервера' })
})

module.exports = app
