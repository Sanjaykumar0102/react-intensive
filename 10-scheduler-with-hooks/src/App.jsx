import Clock from './components/Clock'

import './App.css'

const App = () => {
  return (
    <div className="app-container">
      <button type="button" className="toggle-btn">
        Hide Clock
      </button>
      <Clock />
    </div>
  )
}

export default App
