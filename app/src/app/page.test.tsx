import { expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import Home from './page'

test('la page de contrôle affiche le titre principal', () => {
  render(<Home />)
  expect(screen.getByRole('heading', { level: 1, name: 'TablePulse' })).toBeDefined()
})
