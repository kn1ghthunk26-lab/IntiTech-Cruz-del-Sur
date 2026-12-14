import app from './app.js'
import { env } from './config/env.js'

app.listen(env.port, () => {
  console.log(`API Cruz del Sur lista en http://localhost:${env.port}/api/health`)
})
