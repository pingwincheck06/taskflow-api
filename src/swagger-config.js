module.exports = {
	openapi: '3.0.3',
	info: {
		title: 'TaskFlow API',
		version: '1.0.0',
		description: 'API управления проектами, задачами и комментариями',
	},
	servers: [{ url: '/api' }],
	components: {
		securitySchemes: {
			bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
		},
		schemas: {
			User: {
				type: 'object',
				properties: {
					id: { type: 'integer' },
					name: { type: 'string' },
					email: { type: 'string' },
					role: { type: 'string', enum: ['user', 'admin'] },
				},
			},
			Project: {
				type: 'object',
				required: ['title'],
				properties: {
					id: { type: 'integer' },
					title: { type: 'string' },
					description: { type: 'string' },
					status: { type: 'string', enum: ['planned', 'active', 'completed'] },
					ownerId: { type: 'integer' },
				},
			},
			Task: {
				type: 'object',
				required: ['title', 'projectId'],
				properties: {
					id: { type: 'integer' },
					title: { type: 'string' },
					description: { type: 'string' },
					status: { type: 'string', enum: ['todo', 'in_progress', 'done'] },
					priority: { type: 'string', enum: ['low', 'medium', 'high'] },
					projectId: { type: 'integer' },
					assigneeId: { type: 'integer' },
				},
			},
			Comment: {
				type: 'object',
				required: ['text', 'taskId'],
				properties: {
					id: { type: 'integer' },
					text: { type: 'string' },
					taskId: { type: 'integer' },
					authorId: { type: 'integer' },
				},
			},
		},
	},
	security: [{ bearerAuth: [] }],
	paths: {
		'/auth/register': {
			post: {
				tags: ['Auth'],
				security: [],
				summary: 'Регистрация',
				requestBody: {
					content: {
						'application/json': {
							schema: {
								type: 'object',
								required: ['name', 'email', 'password'],
								properties: {
									name: { type: 'string' },
									email: { type: 'string' },
									password: { type: 'string' },
								},
							},
						},
					},
				},
				responses: {
					201: { description: 'Пользователь создан' },
					400: { description: 'Неверные данные' },
					409: { description: 'Email уже используется' },
				},
			},
		},
		'/auth/login': {
			post: {
				tags: ['Auth'],
				security: [],
				summary: 'Вход',
				requestBody: {
					content: {
						'application/json': {
							schema: {
								type: 'object',
								required: ['email', 'password'],
								properties: {
									email: { type: 'string' },
									password: { type: 'string' },
								},
							},
						},
					},
				},
				responses: {
					200: { description: 'Токены получены' },
					401: { description: 'Неверный пароль' },
				},
			},
		},
		'/auth/refresh': {
			post: {
				tags: ['Auth'],
				security: [],
				summary: 'Обновление токенов',
				requestBody: {
					content: {
						'application/json': {
							schema: {
								type: 'object',
								required: ['refreshToken'],
								properties: { refreshToken: { type: 'string' } },
							},
						},
					},
				},
				responses: {
					200: { description: 'Новые токены' },
					401: { description: 'Недействительный токен' },
				},
			},
		},
		'/auth/logout': {
			post: {
				tags: ['Auth'],
				summary: 'Выход',
				responses: {
					200: { description: 'Выход выполнен' },
					401: { description: 'Не авторизован' },
				},
			},
		},
		'/auth/me': {
			get: {
				tags: ['Auth'],
				summary: 'Текущий пользователь',
				responses: {
					200: {
						description: 'Данные пользователя',
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/User' },
							},
						},
					},
					401: { description: 'Не авторизован' },
				},
			},
		},
		'/projects': {
			get: {
				tags: ['Projects'],
				summary: 'Список проектов',
				parameters: [
					{
						name: 'page',
						in: 'query',
						schema: { type: 'integer', default: 1 },
					},
					{
						name: 'limit',
						in: 'query',
						schema: { type: 'integer', default: 10 },
					},
					{ name: 'status', in: 'query', schema: { type: 'string' } },
					{ name: 'search', in: 'query', schema: { type: 'string' } },
				],
				responses: {
					200: { description: 'Список с пагинацией' },
					401: { description: 'Не авторизован' },
				},
			},
			post: {
				tags: ['Projects'],
				summary: 'Создать проект',
				requestBody: {
					content: {
						'application/json': {
							schema: { $ref: '#/components/schemas/Project' },
						},
					},
				},
				responses: {
					201: { description: 'Проект создан' },
					400: { description: 'Неверные данные' },
					401: { description: 'Не авторизован' },
				},
			},
		},
		'/projects/{id}': {
			parameters: [
				{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
			],
			get: {
				tags: ['Projects'],
				summary: 'Получить проект',
				responses: {
					200: { description: 'Проект' },
					403: { description: 'Нет доступа' },
					404: { description: 'Не найден' },
				},
			},
			put: {
				tags: ['Projects'],
				summary: 'Изменить проект',
				requestBody: {
					content: {
						'application/json': {
							schema: { $ref: '#/components/schemas/Project' },
						},
					},
				},
				responses: {
					200: { description: 'Проект изменён' },
					403: { description: 'Нет прав' },
					404: { description: 'Не найден' },
				},
			},
			delete: {
				tags: ['Projects'],
				summary: 'Удалить проект',
				responses: {
					204: { description: 'Проект удалён' },
					403: { description: 'Нет прав' },
					404: { description: 'Не найден' },
				},
			},
		},
		'/tasks': {
			get: {
				tags: ['Tasks'],
				summary: 'Список задач',
				parameters: [
					{ name: 'page', in: 'query', schema: { type: 'integer' } },
					{ name: 'limit', in: 'query', schema: { type: 'integer' } },
					{ name: 'status', in: 'query', schema: { type: 'string' } },
					{ name: 'priority', in: 'query', schema: { type: 'string' } },
					{ name: 'projectId', in: 'query', schema: { type: 'integer' } },
					{ name: 'search', in: 'query', schema: { type: 'string' } },
				],
				responses: {
					200: { description: 'Список с пагинацией' },
					401: { description: 'Не авторизован' },
				},
			},
			post: {
				tags: ['Tasks'],
				summary: 'Создать задачу',
				requestBody: {
					content: {
						'application/json': {
							schema: { $ref: '#/components/schemas/Task' },
						},
					},
				},
				responses: {
					201: { description: 'Задача создана' },
					403: { description: 'Нет доступа' },
					404: { description: 'Проект не найден' },
				},
			},
		},
		'/tasks/{id}': {
			parameters: [
				{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
			],
			get: {
				tags: ['Tasks'],
				summary: 'Получить задачу',
				responses: {
					200: { description: 'Задача' },
					403: { description: 'Нет доступа' },
					404: { description: 'Не найдена' },
				},
			},
			put: {
				tags: ['Tasks'],
				summary: 'Изменить задачу',
				requestBody: {
					content: {
						'application/json': {
							schema: { $ref: '#/components/schemas/Task' },
						},
					},
				},
				responses: {
					200: { description: 'Задача изменена' },
					403: { description: 'Нет прав' },
					404: { description: 'Не найдена' },
				},
			},
			delete: {
				tags: ['Tasks'],
				summary: 'Удалить задачу',
				responses: {
					204: { description: 'Задача удалена' },
					403: { description: 'Нет прав' },
					404: { description: 'Не найдена' },
				},
			},
		},
		'/comments': {
			get: {
				tags: ['Comments'],
				summary: 'Список комментариев',
				parameters: [
					{ name: 'page', in: 'query', schema: { type: 'integer' } },
					{ name: 'limit', in: 'query', schema: { type: 'integer' } },
					{ name: 'taskId', in: 'query', schema: { type: 'integer' } },
				],
				responses: {
					200: { description: 'Список с пагинацией' },
					401: { description: 'Не авторизован' },
				},
			},
			post: {
				tags: ['Comments'],
				summary: 'Создать комментарий',
				requestBody: {
					content: {
						'application/json': {
							schema: { $ref: '#/components/schemas/Comment' },
						},
					},
				},
				responses: {
					201: { description: 'Комментарий создан' },
					403: { description: 'Нет доступа' },
					404: { description: 'Задача не найдена' },
				},
			},
		},
		'/comments/{id}': {
			parameters: [
				{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
			],
			put: {
				tags: ['Comments'],
				summary: 'Изменить комментарий',
				requestBody: {
					content: {
						'application/json': {
							schema: { $ref: '#/components/schemas/Comment' },
						},
					},
				},
				responses: {
					200: { description: 'Комментарий изменён' },
					403: { description: 'Нет прав' },
					404: { description: 'Не найден' },
				},
			},
			delete: {
				tags: ['Comments'],
				summary: 'Удалить комментарий',
				responses: {
					204: { description: 'Комментарий удалён' },
					403: { description: 'Нет прав' },
					404: { description: 'Не найден' },
				},
			},
		},
	},
}
