import {useState} from 'react'

import Welcome from './components/Welcome'
import './App.css'

const App = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(true)
  return (
    <div className="container">
      <h1>Hello, User</h1>
      <button>Login</button>
      <button>Logout</button>
    </div>
  )
}

export default App
