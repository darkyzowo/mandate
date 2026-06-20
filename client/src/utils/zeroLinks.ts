/** Zero web app — open root; user lands on their workspace home when logged in. */
export const ZERO_APP_URL = 'https://app.zero.inc/';

export function openZeroInNewTab(url: string = ZERO_APP_URL): boolean {
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  return opened !== null;
}
