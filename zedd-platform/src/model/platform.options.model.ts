import { WorkLocation } from './work-location.model'

export interface PlatformOptions {
  headless?: boolean
  userDataDir?: string
  windowSize?: { width: number; height: number }
  /** Used when zedd finds no work location in the user's entries. */
  defaultWorkLocation?: WorkLocation
}
