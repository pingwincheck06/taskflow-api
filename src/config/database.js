const { Sequelize } = require('sequelize')

function createDatabase() {
	if (process.env.NODE_ENV === 'test') {
		return new Sequelize({
			dialect: 'sqlite',
			storage: ':memory:',
			logging: false,
		})
	}

	return new Sequelize(process.env.DATABASE_URL, {
		dialect: 'postgres',
		logging: false,
	})
}

module.exports = createDatabase()
