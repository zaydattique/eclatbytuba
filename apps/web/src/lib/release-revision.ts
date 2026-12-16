// The OS resolves the service working directory to its actual release, not the mutable current symlink.
export function releaseRevision(cwd:string):string|null{
  return /^\/opt\/eclatbytuba\/releases\/([a-f0-9]{40})\/apps\/web$/.exec(cwd)?.[1]??null;
}
