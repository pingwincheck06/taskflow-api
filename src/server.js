require('dotenv').config()
const app = require('./app')
const { sequelize } = require('./models')

const port = process.env.PORT || 3000

async function start() {
	await sequelize.authenticate()
	await sequelize.sync({ alter: process.env.NODE_ENV !== 'production' })
	app.listen(port, '0.0.0.0', () =>
		console.log(`TaskFlow API запущен: http://localhost:${port}/api/docs`),
	)
}

start().catch(error => {
	console.error('Не удалось запустить приложение:', error)
	process.exit(1)
})
