import Header from '../Header'
import Cookies from 'js-cookie'
import {Navigate} from 'react-router'
import './index.css'

const Cart = () => {
  return (
    <>
      <Header />
      <div className="cart-container">
        <img
          src="https://assets.ccbp.in/frontend/react-js/nxt-trendz-cart-img.png"
          alt="cart"
          className="cart-img"
        />
      </div>
    </>
  )
}

export default Cart
