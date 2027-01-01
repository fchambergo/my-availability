import mongoose from "mongoose"

import { env } from "./env.ts"
import { Account } from "./models/account.ts"
import { Session } from "./models/session.ts"
import { Settings } from "./models/settings.ts"
import { User } from "./models/user.ts"
import { Verification } from "./models/verification.ts"

/** Connects, then creates any collection or index the models are missing. */
export async function connectDatabase() {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  await Promise.all(
    [User, Session, Account, Verification, Settings].map((model) =>
      model.init()
    )
  )
}

/** Atlas and other replica sets do. A single local MongoDB does not. */
export async function supportsTransactions() {
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 })
  return Boolean(hello.setName) || hello.msg === "isdbgrid"
}
