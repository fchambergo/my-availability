import { createApp } from "./app.ts"
import { createAuth } from "./auth.ts"
import { connectDatabase } from "./database.ts"
import { env } from "./env.ts"

try {
  await connectDatabase()
} catch (error) {
  console.error(
    "Could not connect to MongoDB. Is it running, and is MONGODB_URI in server/.env right?"
  )
  throw error
}

const app = createApp(await createAuth())
app.listen(env.PORT, env.HOST, (error) => {
  if (error) throw error
  console.log(`API ready on http://${env.HOST}:${env.PORT}`)
})
