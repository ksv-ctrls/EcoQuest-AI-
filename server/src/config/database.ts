import mongoose from 'mongoose'
import dns from 'node:dns'
import { env } from './env.js'

export async function connectDatabase(retries = 5, delayMs = 5000): Promise<void> {
  mongoose.set('strictQuery', true)

  // Register connection lifecycle loggers
  mongoose.connection.on('connecting', () => {
    console.log('Mongoose: Connecting to MongoDB...')
  })

  mongoose.connection.on('connected', () => {
    console.log('Mongoose: Connected successfully to MongoDB.')
  })

  mongoose.connection.on('error', (err) => {
    console.error('Mongoose: Database connection error:', err)
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('Mongoose: Disconnected from MongoDB.')
  })

  // Watch for index building statuses on all registered models
  mongoose.connection.once('open', () => {
    console.log('Mongoose: Connection fully open. Checking model index builds...')
    const registeredModels = mongoose.modelNames()
    console.log(`Mongoose: Registered models: [${registeredModels.join(', ')}]`)
    
    registeredModels.forEach((modelName) => {
      const model = mongoose.model(modelName)
      model.on('index', (error) => {
        if (error) {
          console.error(`Mongoose: Index build error on model [${modelName}]:`, error)
        } else {
          console.log(`Mongoose: Indexes verified/built successfully on model [${modelName}].`)
        }
      })
    })
  })

  // Check Node's c-ares DNS configuration. If it is only using localhost/loopback,
  // Node's DNS resolver will fail to query SRV/TXT records from MongoDB Atlas.
  // We can automatically set public DNS servers as a fallback.
  try {
    const currentServers = dns.getServers()
    const isLoopbackOnly = currentServers.every(s => s === '127.0.0.1' || s === '::1' || s === 'localhost')
    if (isLoopbackOnly || currentServers.length === 0) {
      console.log('Mongoose: Only loopback/empty DNS servers detected. Configuring public DNS resolvers (1.1.1.1, 8.8.8.8) to allow SRV/TXT record resolution.')
      dns.setServers(['1.1.1.1', '8.8.8.8'])
    }
  } catch (dnsErr: any) {
    console.warn('Mongoose: Failed to configure fallback DNS servers:', dnsErr.message)
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(`Mongoose: Database connection attempt ${attempt}/${retries}...`)
      // Strip potentially raw URI trailing/leading whitespace
      const connectionUri = env.mongoUri.trim()
      await mongoose.connect(connectionUri)
      return
    } catch (err: any) {
      console.error(`Mongoose: Connection attempt ${attempt} failed:`, err.message)
      
      // If we hit a querySrv or DNS resolution issue, try setting public DNS servers as a fallback
      if (err.message && (err.message.includes('querySrv') || err.message.includes('ECONNREFUSED') || err.message.includes('ENOTFOUND'))) {
        try {
          const currentServers = dns.getServers()
          if (!currentServers.includes('1.1.1.1') && !currentServers.includes('8.8.8.8')) {
            console.log(`Mongoose: Detected potential DNS issue. Switching to public DNS servers (1.1.1.1, 8.8.8.8) for c-ares resolution...`)
            dns.setServers(['1.1.1.1', '8.8.8.8'])
          }
        } catch (dnsErr: any) {
          console.error('Mongoose: Failed to set public DNS servers on retry:', dnsErr.message)
        }
      }

      if (attempt === retries) {
        throw new Error(`Mongoose: Failed to connect to MongoDB after ${retries} attempts.`)
      }
      console.log(`Mongoose: Retrying in ${delayMs / 1000} seconds...`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
}

