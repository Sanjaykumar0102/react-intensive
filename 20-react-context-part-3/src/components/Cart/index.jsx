import Header from '../Header'
import CartListView from '../CartListView'
import CartContext from '../../context/CartContext'
import {use} from 'react'
import EmptyCartView from '../EmptyCartView'
import './index.css'

const Cart = () => {
  const value = use(CartContext)
  const {cartList} = value
  const cartListLength = cartList.length
  return (
    <>
      <Header />
      <div className="cart-container">
        <div className="cart-content-container">
          <h1 className="cart-heading">My Cart</h1>
          {cartListLength == 0 ? <EmptyCartView /> : <CartListView />}
        </div>
      </div>
    </>
  )
}

export default Cart
