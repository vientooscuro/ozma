import dns from 'node:dns'
import { readFileSync } from 'node:fs'

const url = new URL(process.argv[2] + '/api/views/realtime')
url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
if (process.argv[3] === 'local') {
  // Same loopback mapping as curl --resolve, retaining Host and TLS validation.
  dns.lookup = (_host, options, callback) => {
    const address = '127.0.0.1'
    if (options.all) callback(null, [{ address, family: 4 }])
    else callback(null, address, 4)
  }
}

function fail() {
  console.error('Expected an initial realtime schema snapshot')
  process.exit(1)
}

setTimeout(fail, 15000)
try {
  const { ticket } = JSON.parse(readFileSync(0, 'utf8'))
  if (typeof ticket !== 'string' || ticket.length !== 32) fail()
  const socket = new WebSocket(url)
  socket.onerror = socket.onclose = fail
  socket.onopen = () => {
    socket.send(ticket)
    socket.send('[]')
  }
  socket.onmessage = ({ data }) => {
    try {
      const snapshot = JSON.parse(data)
      if (!Number.isInteger(snapshot.schema) || !snapshot.topics) fail()
      socket.close()
      process.exit(0)
    } catch {
      fail()
    }
  }
} catch {
  fail()
}
