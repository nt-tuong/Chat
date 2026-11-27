// stages.ts
export enum LifecycleStage {
  // Initialization
  INIT = 'init',
  DOM_READY = 'domReady',

  // Shadow DOM stages
  SHADOW_ROOT_CREATED = 'shadowRootCreated',
  SHADOW_ROOT_ATTACHED = 'shadowRootAttached',

  // Style stages
  STYLES_LOADING = 'stylesLoading',
  STYLES_PROCESSED = 'stylesProcessed',
  STYLES_INJECTED = 'stylesInjected',

  // App stages
  APP_MOUNTED = 'appMounted',
  APP_READY = 'appReady',

  // Cleanup
  APP_UNMOUNTING = 'appUnmounting',
  APP_DESTROYED = 'appDestroyed',
}

export const LIFECYCLE_ORDER = [
  LifecycleStage.INIT,
  LifecycleStage.DOM_READY,
  LifecycleStage.SHADOW_ROOT_CREATED,
  LifecycleStage.SHADOW_ROOT_ATTACHED,
  LifecycleStage.STYLES_LOADING,
  LifecycleStage.STYLES_PROCESSED,
  LifecycleStage.STYLES_INJECTED,
  LifecycleStage.APP_MOUNTED,
  LifecycleStage.APP_READY,
  LifecycleStage.APP_UNMOUNTING,
  LifecycleStage.APP_DESTROYED,
] as const;
