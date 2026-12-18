# `ApplicationStore` instance API
  
`ApplicationStore` is the class instance returned from `createState(state)`. Below is an overview of the methods found in it.\
Any mention of `state` is a reference to your initial state, which you pass into the `createState(state)` function

## Instance Methods

`getState(): state`

* Get [a copy of] the current application state

```typescript
  getState(): state;
```

`multiple(changes): void`:

* Update multiple keys in state before notifying subscribers.

```typescript
  multiple(changes: Partial<state>): void;
```

`reset(clearSubscribers?): void`

* Reset the instance to its initialized state while preserving subscribers.
* Pass `true` into the function if you want to also clear all state subscribers.

```typescript
  /**
   * @param {boolean} clearSubscribers -> when true, resets state AND removes
   * any current listeners.
   */
  reset(clearSubscribers?: boolean): void;
```

`serialize(keys?, replacer?): string`

* Get the current state (or only `keys`) as a JSON string.
* Optionally takes a `JSON.stringify` replacer, for values JSON can't hold (e.g. `Set` or `Map`).

```typescript
  /**
   * @param {string[]} keys -> (Optional) state keys to include
   * @param {Function} replacer -> (Optional) `JSON.stringify` replacer
   *
   * @returns {string} JSON string
   */
  serialize(
    keys?: (keyof state)[],
    replacer?: (key: string, value: any) => any
  ): string;
```

`hydrate(saved, reviver?): boolean`

* Restore state from `serialize` output (or a plain object), notifying subscribers once.
* Keys your state does not have are ignored.
* Saved data that can't be read (invalid JSON, or not an object) is ignored too: state stays as it was, and `hydrate` returns `false`.
* Optionally takes a `JSON.parse` reviver, used when `saved` is a string.

```typescript
  /**
   * @param {string | object} saved -> JSON string or object of state values
   * @param {Function} reviver -> (Optional) `JSON.parse` reviver
   *
   * @returns {boolean} `true` if `saved` was read, `false` if it was ignored
   */
  hydrate(
    saved: string | Partial<state>,
    reviver?: (key: string, value: any) => any
  ): boolean;
```

`subscribe(fn): unsubscribeFn`

* Subscribe to the state instance. Returns an `unsubscribe` function

```typescript
  /**
   * @param {Function} listener -> function to call on state update
   * 
   * @returns {Function} Unsubscribe function
   */
  subscribe(listener: ListenerFn): Unsubscriber;
```

`subscribeOnce(l: ListenerFn, key?: string, valueCheck?: (v: any) => boolean): unsubscribeFn`

* Without a `key`, call the listener on the next state update, then unsubscribe.
* With a `key`, wait until that key is updated, then unsubscribe.
* Optionally takes a value-checker (with a `key`) in case you want to wait for a particular value.

```typescript
  /**
   * @param {Function} listener -> Listener function
   * @param {string} key -> (Optional) Key to check for updates
   * @param {Function} valueCheck -> (Optional) assert the value of 
   * `key` when state is updated.
   * 
   * @returns {Function} Unsubscribe function
   */
  subscribeOnce(listener: ListenerFn): Unsubscriber;
  subscribeOnce(
    listener: ListenerFn,
    key: string,
    valueCheck?: (value: any) => boolean
  ): Unsubscriber;
```

`subscribeToKeys(l: ListenerFn, keys: string[], valueCheck?: (key: string, value: any) => boolean): unsubscribeFn`

* Subscribe to changes applied to a subset of state properties.
* The listener receives only the watched keys that changed, so any of them may be missing.
* Optionally takes a value-checker in case you want to listen for particular values.

```typescript
  /**
   * @param {Function} listener -> Listener function
   * @param {string[]} keys -> List of state keys to "watch" for updates
   * @param {Function} valueCheck -> (Optional) return `true` to pass a
   * key's new value to the listener
   * 
   * @returns {Unsubscriber} -> Unsubscribe function
   */
  subscribeToKeys(
    listener: ListenerFn,
    keys: string[],
    valueCheck?: (key: string, value: any) => boolean
  ): Unsubscriber;
```

## Instance Properties

`subscribers: number`

* The number of current subscribers (read-only).

---

## Additional notes

**Note:** In addition to the listed values, any key in your initial state will be turned into an instance method. Because of this, a key can't share a name with one of the methods above, `subscribers`, or anything every object inherits (such as `toString`); `createState` throws if it does. For example:

```typescript
type User = { name: string }

const userState = createState({ user: null as User | null })
```

returns an instance that you can use like this:

```typescript
userState.user({ name: "Jeremy" });
userState.multiple({ user: { name: "Jeremy" }})

userState.user(null);
```
