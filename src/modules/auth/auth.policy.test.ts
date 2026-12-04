import { describe, expect, it } from 'vitest'
import { environment } from '../../config/env'
import { isAllowedGithubAccount } from './auth.policy'

describe('GitHub account authorisation', () => {
  it('allows the approved GitHub account', () => {
    expect(isAllowedGithubAccount(environment.ALLOWED_GITHUB_ACCOUNT)).toBe(true)
  })

  it('rejects another GitHub account', () => {
    expect(isAllowedGithubAccount('99999999')).toBe(false)
  })
})
