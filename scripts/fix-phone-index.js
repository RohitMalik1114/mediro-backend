import dotenv from 'dotenv'
dotenv.config()

import mongoose from 'mongoose'

async function main() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.error('MONGO_URI missing in .env')
    process.exit(1)
  }

  console.log('Connecting to MongoDB...')
  await mongoose.connect(uri, { family: 4 })

  const coll = mongoose.connection.collection('users')

  console.log('Existing indexes:')
  console.log(await coll.indexes())

  const countNull = await coll.countDocuments({ phone: null })
  console.log('Documents with phone:null ->', countNull)

  if (countNull > 0) {
    console.log('Unsetting phone field from documents where phone is null...')
    const r = await coll.updateMany({ phone: null }, { $unset: { phone: '' } })
    console.log('Modified documents:', r.modifiedCount)
  }

  // Find duplicate non-null phone values
  const duplicates = await coll
    .aggregate([
      { $match: { phone: { $exists: true, $ne: null } } },
      { $group: { _id: '$phone', count: { $sum: 1 }, ids: { $push: '$_id' } } },
      { $match: { count: { $gt: 1 } } }
    ])
    .toArray()

  if (duplicates.length > 0) {
    console.error('Found duplicate phone values (non-null). Resolve these manually before creating unique index:')
    console.error(JSON.stringify(duplicates, null, 2))
    await mongoose.disconnect()
    process.exit(1)
  }

  // Drop existing phone index if present
  const indexes = await coll.indexes()
  const phoneIndex = indexes.find(i => i.key && i.key.phone === 1)
  if (phoneIndex) {
    console.log('Dropping index', phoneIndex.name)
    try {
      await coll.dropIndex(phoneIndex.name)
    } catch (err) {
      console.warn('Failed to drop index:', err.message || err)
    }
  }

  // Create a partial unique index that only applies to documents where phone is a string
  console.log('Creating partial unique index on phone...')
  await coll.createIndex({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $exists: true, $type: 'string' } } })

  console.log('Index created. Current indexes:')
  console.log(await coll.indexes())

  await mongoose.disconnect()
  console.log('Done')
}

main().catch(err => {
  console.error('Migration failed:', err)
  process.exit(1)
})
