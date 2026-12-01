import { api } from '../api/client.js'
import { cached } from './cache.js'

// Cached reads for use(). Mutations (search, generate, save) call refresh() with the prefixes they change.
export const healthResource = () => cached('health', () => api.health())
export const historyResource = (type) => cached(`history:${type || 'all'}`, () => api.history(type))
export const documentsResource = () => cached('documents', () => api.listDocuments())
export const documentResource = (name) => cached(`document:${name}`, () => api.getDocument(name))
