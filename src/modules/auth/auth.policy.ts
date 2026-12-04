import { environment } from '../../config/env'

export function isAllowedGithubAccount(accountId: string): boolean {
  return accountId === environment.ALLOWED_GITHUB_ACCOUNT
}
