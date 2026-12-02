const { DataTypes } = require('sequelize')
const sequelize = require('../config/database')

const User = sequelize.define('User', {
	id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
	name: { type: DataTypes.STRING(100), allowNull: false },
	email: {
		type: DataTypes.STRING(150),
		allowNull: false,
		unique: true,
		validate: { isEmail: true },
	},
	password: { type: DataTypes.STRING, allowNull: false },
	role: {
		type: DataTypes.ENUM('user', 'admin'),
		allowNull: false,
		defaultValue: 'user',
	},
	refreshToken: { type: DataTypes.TEXT, allowNull: true },
})

const Project = sequelize.define('Project', {
	id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
	title: { type: DataTypes.STRING(120), allowNull: false },
	description: { type: DataTypes.TEXT, allowNull: true },
	status: {
		type: DataTypes.ENUM('planned', 'active', 'completed'),
		defaultValue: 'planned',
	},
})

const Task = sequelize.define('Task', {
	id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
	title: { type: DataTypes.STRING(120), allowNull: false },
	description: { type: DataTypes.TEXT, allowNull: true },
	status: {
		type: DataTypes.ENUM('todo', 'in_progress', 'done'),
		defaultValue: 'todo',
	},
	priority: {
		type: DataTypes.ENUM('low', 'medium', 'high'),
		defaultValue: 'medium',
	},
})

const Comment = sequelize.define('Comment', {
	id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
	text: { type: DataTypes.TEXT, allowNull: false },
})

User.hasMany(Project, {
	foreignKey: 'ownerId',
	as: 'projects',
	onDelete: 'CASCADE',
})
Project.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' })
Project.hasMany(Task, {
	foreignKey: 'projectId',
	as: 'tasks',
	onDelete: 'CASCADE',
})
Task.belongsTo(Project, { foreignKey: 'projectId', as: 'project' })
User.hasMany(Task, {
	foreignKey: 'assigneeId',
	as: 'assignedTasks',
	onDelete: 'SET NULL',
})
Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' })
Task.hasMany(Comment, {
	foreignKey: 'taskId',
	as: 'comments',
	onDelete: 'CASCADE',
})
Comment.belongsTo(Task, { foreignKey: 'taskId', as: 'task' })
User.hasMany(Comment, {
	foreignKey: 'authorId',
	as: 'comments',
	onDelete: 'CASCADE',
})
Comment.belongsTo(User, { foreignKey: 'authorId', as: 'author' })

module.exports = { sequelize, User, Project, Task, Comment }
