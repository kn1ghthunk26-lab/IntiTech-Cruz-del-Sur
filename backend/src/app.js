import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import rutas from './routes/index.js'
import { noEncontrado, manejarErrores } from './middlewares/errorHandler.js'

const app = express()
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: env.frontendUrl }))
app.use(express.json({ limit: '100kb' }))

app.use('/api', rutas)
app.use(noEncontrado)
app.use(manejarErrores)

export default app
