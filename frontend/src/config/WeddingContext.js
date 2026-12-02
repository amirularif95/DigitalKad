import { createContext, useContext } from 'react'
import { wedding } from './wedding.js'

export const WeddingContext = createContext(wedding)
export const useWedding = () => useContext(WeddingContext)
