import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { iniciarConta } from './store/conta'
import { manterVagasEmDia } from './store/vagasServidor'
import { iniciarTema } from './lib/tema'
import { guardarConvite } from './lib/convite'

guardarConvite()

iniciarTema()
iniciarConta()
manterVagasEmDia()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
