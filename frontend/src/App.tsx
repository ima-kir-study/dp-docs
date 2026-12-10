import { useState } from 'react'
import { Layout, type Step } from './components/Layout/Layout'

export function App() {
  const [step] = useState<Step>('upload')

  return (
    <Layout step={step}>
      <h1>Загрузка документа</h1>
    </Layout>
  )
}
