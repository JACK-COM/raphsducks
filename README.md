# Raph's Ducks v4

- A simple Javascript state manager.
- API is based on the Redux core
  - Subscribe to state with `subscribe` (returns an unsubscription function)
  - Get a copy of current state with `getState`
  - NO REDUCERS! Just update the key(s) you want with the data you expect.
- Can be used in a NodeJS backend, or with any UI library (React, Vue, Svelte, etc)

This library can be used alone, with or without a UI framework, and in combination with other state managers. Here's what you do:

1) Define a state, and
2) Use it.

If it isn't the simplest state-manager you have ever encountered, I'll ...\
I'll eat my very ~~javascript~~ typescript.

---

- [Raph's Ducks v4](#raphs-ducks-v4)
  - [Installation](#installation)
  - [Quick start](#quick-start)
  - [Define your state](#define-your-state)
    - [Use TypeScript](#use-typescript)
  - [Update your state instance](#update-your-state-instance)
  - [Subscribe to state updates](#subscribe-to-state-updates)
    - [Disposable subscriptions](#disposable-subscriptions)
    - [Tactical Subscriptions](#tactical-subscriptions)
      - [Listen for ANY change to specific keys](#listen-for-any-change-to-specific-keys)
      - [Listen for SPECIFIC CHANGES to specific keys](#listen-for-specific-changes-to-specific-keys)
  - [Preserving state](#preserving-state)
    - [LocalStorage with serialize](#localstorage-with-serialize)
    - [Values JSON can't hold](#values-json-cant-hold)
  - [Use with frontend frameworks](#use-with-frontend-frameworks)
  - [Reference](#reference)
    - [createState](#createstate)
    - [ApplicationStore](#applicationstore)
    - [Store Instance](#store-instance)
    - [State Representation](#state-representation)
    - [Listener Functions](#listener-functions)
      - [Example Listener](#example-listener)
  - [What does it NOT do?](#what-does-it-not-do)
  - [Deprecated Versions](#deprecated-versions)
    - [Migrating from `v3x` to `v4x`](#migrating-from-v3x-to-v4x)
    - [Migrating from `v1x` to `v2x`](#migrating-from-v1x-to-v2x)
  - [iFAQs (Infrequently Asked Questions)](#ifaqs-infrequently-asked-questions)
    - [What is `raphsducks`?](#what-is-raphsducks)
    - [How is it similar to Redux?](#how-is-it-similar-to-redux)
    - [How is it different from Redux?](#how-is-it-different-from-redux)
    - [1. Why did you choose that name?](#1-why-did-you-choose-that-name)
    - [2. Does this need React or Redux?](#2-does-this-need-react-or-redux)
    - [3. Can I use this in \[React, Vue, Svelte ... \]?](#3-can-i-use-this-in-react-vue-svelte--)
    - [4. Why not just use redux?](#4-why-not-just-use-redux)
    - [5. Anything else I should know?](#5-anything-else-i-should-know)
  - [Development](#development)
  - [Release notes](#release-notes)

## Installation

```bash
npm i @jackcom/raphsducks
```

---

## Quick start

The following snippet is a high-level overview. If you're working with typescript, see [Use TypeScript](#use-typescript)

```ts
import createState from '@jackcom/raphsducks';

// The state instance you will actually use.
const store = createState({
  todos: [],
  truthy: false,
  counter: 0,
  nullableString: ''
});

// 1. Update a key at a time
store.todos([ /* ... */ ]);
store.truthy(true);
store.counter(1);

// 2. Update multiple keys at a time
store.multiple({ todos: [/* ... */], counter: 4 })

// 3. Check for changes
const { counter, todos } = store.getState();

// 4. Subscribe to changes
const unsubscribe = store.subscribe((state) => {
  const { counter, todos } = state;
  // ... do something with changes
})
```

---

## Define your state

`raphsducks` exports a single function, `createState`. Use it to create an object that you can observe or update in different ways from your state representation.

```ts
import createState from '@jackcom/raphsducks';

// An object-literal you supply for your initial state.
const initialState = {
    todos: [],
    truthy: false,
    counter: 0,
    nullableString: ''
}

// Your state instance (for subscribing and updating the initial state).
const store = createState(initialState);

// (OPTIONAL) export for use in other parts of your app
export default store;
```

> [!NOTE]
> A typescript key initialized with `null` will _always_ expect `null` as an update value. To limit type assertion errors, use `<type> | null` for falsy types.
>
> Example: `{ myString: '' as string | null }` eliminates type errors when you call `store.myString(null)`.
>
> This is not an issue if you are using vanilla JavaScript.
  
In the example above, every key (`todos`, `truthy`, `counter` and `nullableString`) becomes a function on `store`.

### Use TypeScript

Cast object types in your initial state to avoid type assertion errors. This prevents array types from being initialized as `never[]`, and lets the instance know what keys to expect from any child objects.

- **Inline type definitions** (recommended)

  ```ts
  // A single `To do` object (e.g. for a to-do list)
  type ToDo = { title: string, done: boolean };

  // Create an instance with your initial state. This example uses inline type
  // definitions.
  const store = createState({
      todos: [] as ToDo[], // require an array of `ToDo` objects
      truthy: false, // boolean (inferred)
      counter: 0, // number (inferred)
      nullableString: '' as string | null // will allow `null` for this key
  });
  ```

- **Initial State Type Definition**

  You can optionally create a type definition for the entire state.
  This is not recommended because you need to update the type and the initial state object.

  - **Example 1**: Type-cast your initial state to get TS warnings for missing properties.

    ```ts
    // IMPORTANT: Use "<type> | null" for any key that can be null.
    type ToDo = { title: string, done: boolean };
    type MyState = {
      todos: ToDo[];
      truthy: boolean;
      counter: number;
      nullableString: string | null;
    };
    
    const initialState: MyState = { 
      todos: [],
      truthy: false,
      counter: 0,
      nullableString: null
    };

    const store = createState(initialState);
    ```

  - **Example 2**: Type-cast the `createState` function itself

    ```ts
    type MyState = {
      todos: ToDo[];
      truthy: boolean;
      counter: number;
      nullableString: string | null;
    };

    const store = createState<MyState>({ todos: [], truthy: false, counter: 0, nullableString: null });
    store.truthy("A string"); // TS Error: function expects boolean
    ```

## Update your state instance

You can update one key at a time, or several at once. In TypeScript, the value type is expected to be the same as the initial value type in state. Other types can usually be inferred.

```ts
// Ex. 1: Update one key at a time
// Notify subscribers that "todos" was changed
store.todos([{ title: "Write code", done: true }]); 

// Notify subscribers that "truthy" was changed
store.truthy(false); 

// Ex. 2: Update several keys at once. Subscribers are notified once per 'multiple' call.
// Notify subscribers that "truthy" and "todos" were changed
store.multiple({
    todos: [{ title: "Write code", done: true }],
    truthy: true,
}); 
```

> [!WARNING]
> Update object properties carefully (e.g. merge `Array` properties before supplying them in `args`). The library
> overwrites key values with what you provide.

```ts
// Updating an array property (CORRECT WAY)
const oldTodos = store.getState().todos
const newTodos = [...oldTodos, { title: "New task", done: false }]

store.multiple({
    todos: newTodos,
    truthy: true,
});
```

---

## Subscribe to state updates

Your state subscriber (or _listener_) takes two values: the updated `state` values, and a list of just-updated state property names.

1. The updated `state` object-literal.
2. list of keys that were just updated.

Every subscription returns an `unsubscribe` function. Use this to stop listening for updates, or to clean up when a frontend component is removed from the DOM.

```ts
// An example local reference for the values you want from state
let myTodos = [];

// Create an unsubscriber by subscribing to a state instance
const unsubscribe = store.subscribe((state, updatedKeys) => {
    // Check if a value you care about was updated.
    if (updatedKeys.includes("todos")) myTodos = state.todos
});

// stop listening to state updates
unsubscribe();
```

`state.subscribe()` listens to _every change_ that happens to your state. However, you may have to check the updated object to see if the new state has the values you want.

There are other ways to subscribe to your state instance. Some of them allow you to guarantee what _values_ should be in state before calling your listener.

### Disposable subscriptions

[`subscribeOnce`](#applicationstore) allows you to listen until a specfic key (or any key) is updated. It will auto-unsubscribe after calling your listener.

- **Listen for only the next state update**

  Wait for the next state update to trigger an action, regardless of what gets updated:

  ```ts
  const unsubscribe = store.subscribeOnce(() => {
      doSomethingElse();
  });

  // Cancel the trigger by unsubscribing:
  unsubscribe(); // 'doSomethingElse' won't get called.
  ```

- **Subscribe only once to a specific key**

  Listen until a specific item gets updated. The value is guaranteed to be on the updated state object. This example uses a `state.todos` array:

  ```ts
  const unsubscribe = store.subscribeOnce((state) => {
      const todos = state.todos;
      doSomethingWith(todos);
  }, 'todos');

  // You can pre-emptively skip the state-update by unsubscribing first:
  unsubscribe(); // 'doSomethingWith' won't get called when state updates
  ```

- **Subscribe once to a specific value**

  Listen until a specific item gets updated with a _a specific value_.\
  The value is guaranteed to be on the updated state object. We'll use `state.counter` for our example.

  ```ts
  const unsubscribe = store.subscribeOnce(
    // `state.counter` >= 3 here because of the extra parameters below.
    // This gets called once.
    ({ counter }) => doSomethingWith(counter), 

    // tell us when "state.counter" changes
    'counter', 

    // only call the listener if "state.counter" is 3 or greater
    (count) => count >= 3
  );

  // Pre-emptively skip the state-update by unsubscribing first:
  unsubscribe(); // 'doSomethingWith' won't get called when state updates
  ```

### Tactical Subscriptions

Use `subscribeToKeys` to listen for updates to specific keys.

#### Listen for ANY change to specific keys

Trigger updates whenever your specified keys are updated.
_At least one_ value is guaranteed to be present, because the state object can be updated in any order by any part of your app.

```ts
const unsubscribe = store.subscribeToKeys(
  (state) => {
    // This will continue to receive updates for both keys until you unsubscribe
    const {todos, counter} = state; // "todos" OR "counter" may be undefined
    if (todos !== undefined) doSomethingWith(todos);
    if (counter !== undefined) doSomethingElseWith(counter);
  }, 
  
  // Only tell us when either of these keys changes
  ['todos', 'counter']
);

// Unsubscribe from updates when done:
unsubscribe(); 
```

> [!Note]
> BOTH values will be present if your app does a `store.multiple( ... )` update that includes both keys.

#### Listen for SPECIFIC CHANGES to specific keys

You can mitigate uncertainty by providing a value-checker. While it doesn't guarantee that your keys will be present, you may at least ensure that the keys have the values you want on them.

```ts
const unsubscribe = store.subscribeToKeys(
  // LISTENER: Run this when state.todos and/or state.counter is changed
  (state) => {
    // EITHER "todos" OR "counter" may be undefined. At least one key
    // is guaranteed to be present.
    const {todos, counter} = state;
    // If "todos" is present, it will have more than 3 todos (see VALUE-CHECKER below)
    if (todos !== undefined) doSomethingWith(todos);
    // If "counter" is present, it will be >= 3 (see VALUE-CHECKER below)
    if (counter !== undefined) doSomethingElseWith(counter);
  }, 

  // KEYS: listen for changes to "state.counter" OR "state.todos"
  ['todos', 'counter'], 
  
  // VALUE-CHECKER: make sure the keys have specific values
  (key, value) => {
    // call LISTENER only when "state.counter" changes to 3 or greater
    // (TypeScript can't tell which key's value this is, so check its type too.)
    if (key === "counter") return typeof value === "number" && value >= 3;

    // call LISTENER when state has more than 3 todos added
    if (key === "todos") return Array.isArray(value) && value.length > 3;

    return false;
  }
);

// Stop listening when done:
unsubscribe();
```

## Preserving state

Since this is an unopinionated library, you can preserve your state data in any manner that best-fits your application. `serialize` returns your state (or only the keys you name) as a JSON string, and `hydrate` puts it back:

```ts
const saved = store.serialize(); // JSON string: "{\"counter\":0 ... }"
const savedTodos = store.serialize(["todos"]); // only "todos"

store.hydrate(saved); // restores every saved key in one update
```

`hydrate` ignores any saved key your state no longer has, so data saved by an older version of your app loads without errors. If a key's _type_ changed between versions, converting the old value is up to you.

Saved data that can't be read (invalid JSON, or anything but an object) leaves your state untouched, and `hydrate` returns `false` instead of throwing. A successful read returns `true`.

### LocalStorage with serialize

```ts
// EXAMPLE: save user state to localStorage
localStorage.setItem("user", store.serialize());

// EXAMPLE: load it back on startup
const saved = localStorage.getItem("user");
if (saved) store.hydrate(saved);
```

### Values JSON can't hold

`JSON.stringify` turns a `Set` or `Map` into `{}` and a `Date` into a string. Pass a replacer to `serialize` and a reviver to `hydrate` to convert them yourself:

```ts
const store = createState({ tags: new Set<string>() });

const saved = store.serialize(undefined, (_key, value) =>
  value instanceof Set ? { $set: [...value] } : value
);

store.hydrate(saved, (_key, value) =>
  value && value.$set ? new Set(value.$set) : value
);
```

Methods on class instances are not preserved: a restored object is a plain object unless your reviver rebuilds it.

---

## Use with frontend frameworks

A store works anywhere JavaScript runs, so there is no adapter to install. Each guide below shows a small helper that subscribes when a component mounts and unsubscribes when it unmounts.

- [React](/readme-examples/README-REACTJS.md): a `useStoreValue` hook built on `useSyncExternalStore`
- [Vue 3](/readme-examples/README-VUEJS.md): a `useStoreValue` composable
- [Svelte](/readme-examples/README-SVELTE.md): a readable store you can use with `$store` syntax

---

## Reference

### createState

```ts
  createState(state: { [x:string]: any }): ApplicationStore
```

- Default Library export. Creates a new `state` instance using the supplied initial state.\
  Parameters:
  - `initialState`: Your state-representation (an object-literal representing every key and initial value for your global state).
- **Returns**: a [state instance](#applicationstore "ApplicationStore").

---

### ApplicationStore

State instance returned from `createState()`. View full API and method explanations in [API](/readme-pages/API.md). Below, `S` is the type of your initial state.

```ts
type Store<S> = {
  getState(): S;

  multiple(changes: Partial<S>): void;

  reset(clearSubscribers?: boolean): void;

  serialize(keys?: (keyof S)[], replacer?: (key: string, value: any) => any): string;

  hydrate(saved: string | Partial<S>, reviver?: (key: string, value: any) => any): boolean;

  subscribe(listener: ListenerFn<S>): Unsubscriber;

  subscribeOnce(listener: ListenerFn<S>): Unsubscriber;
  subscribeOnce<K extends keyof S>(
      listener: ListenerFn<Pick<S, K>>,
      key: K,
      valueCheck?: (value: S[K]) => boolean
  ): Unsubscriber;

  subscribeToKeys<K extends keyof S>(
      listener: ListenerFn<Partial<Pick<S, K>>>,
      keys: K[],
      valueCheck?: (key: K, value: S[K]) => boolean
  ): Unsubscriber;

  /** Number of current subscribers */
  readonly subscribers: number;
} & {
  // One updater per key in the object passed into 'createState'
  [K in keyof S]: (value: S[K]) => void;
};
```

---

### Store Instance

An [`ApplicationStore`](#applicationstore) instance with full subscription capabilities. This is distinct from your [_**state representation**_](#state-representation).

> [!TIP]
> The `Store` manages your `state representation`.

---

### State Representation

The plain JS object literal that you pass into `createState`.\
This object IS your application _state_: it contains any properties you want to track and update in an application. You manage your **state representation** via the [`Store Instance`](#store-instance).

---

### Listener Functions

A `listener` is a function that reacts to state updates. It expects one or two arguments:

- `state: { [x:string]: any }`: the updated `state` object.
- `updatedItems: string[]`: a list of keys (`state` object properties) that were just updated.

---

#### Example Listener

A basic Listener receives the updated application state, and the names of any changed properties, as below:

```ts
// Assume you have a local copy of some state value here
let localTodos: ToDo[] = [];

function myListener(newState: { todos: ToDo[] }, updatedKeys: string[]) {
  // Check if your property was one of the recently-updated keys.
  // (Comparing `newState.todos === localTodos` won't work: every listener
  // receives a fresh copy of state.)
  if (!updatedKeys.includes("todos")) return;

  // `state.todos` changed: do something with it! Be somebody!
  localTodos = newState.todos;
}
```

You can define your `listener` where it makes the most sense (i.e. as either a standalone function or a method on a UI component)

---

## What does it NOT do?

This is a purely in-memory state manager: it does NOT

- Write to storage (e.g. `localStorage`, `sessionStorage` or a database). `serialize` and `hydrate` hand you a string; where it goes is up to you.
- Prevent you from implementing any additional storage mechanisms
- Conflict with any other state managers

---

## Deprecated Versions

Looking for something? Some items may be in [`v.0.5.x` documentation](/README-v-0XX.md), if you can't find them here. Please note that any version below `1.X.X` is very extremely unsupported, and may elicit sympathetic looks and "tsk" noises.

---

### Migrating from `v3x` to `v4x`

`v4` changes a few TypeScript types, one method, and two runtime behaviors. Plain JavaScript code is affected by the `serialize`, frozen-state and method-name changes only.

- **`serialize(modified)` is now `serialize(keys?, replacer?)`.** If you passed a modified copy of your state, call `JSON.stringify(yourCopy)` instead. To load saved state, use the new `hydrate`.
- **Unknown keys are type errors.** `store.typo(1)` used to compile and fail at runtime; TypeScript now rejects it.
- **`subscribeToKeys` listeners receive a `Partial` state.** A watched key may be missing from an update, so check it before use.
- **`subscribeOnce` needs a key to use a value check.** `subscribeOnce(listener, undefined, check)` never ran the check, so it is now a type error.
- **Your initial-state object is no longer frozen.** `createState` keeps its own copy, so mutate yours if you like; the store will not notice.
- **Method names can't be state keys.** A key such as `reset`, `subscribe` or the new `hydrate` used to replace that method silently; `createState` now throws instead. The same goes for names every object inherits, such as `toString` and `constructor`.

### Migrating from `v1x` to `v2x`

Although not exactly "deprecated", `v1.X.X` will receive reduced support as of June 2022. It is recommended that you upgrade to the `v2.X.X` library as soon as possible. The migration should be as simple as running `npm i @jackcom/raphsducks@latest`, since the underlying API has not changed.

---

## iFAQs (Infrequently Asked Questions)

### What is `raphsducks`?

  > A publish/subscribe state-management system: originally inspired by Redux, but hyper-simplified.

_Raphsducks_ is a very lightweight library that mainly allows you to instantiate a global state and subscribe to changes made to it, or subsets of it.\
You can think of it as a light cross between [Redux](https://www.npmjs.com/package/redux) and [PubSub](https://www.npmjs.com/package/pubsub-js). Or imagine those two libraries got into a fight in a cloning factory, and some of their DNA got mixed in one of those vats of mystery goo that clones things.

---

### How is it similar to Redux?

- You can define a unique, shareable, subscribable Application State
- Uses a `createState` function helper for instantiating the state
- Uses `getState`, and `subscribe` methods (for getting a copy of current state, and listening to updates).
  - `subscribe` even returns an unsubscribe function!

---

### How is it different from Redux?

- **You can use it in a pure NodeJS environment**
- No `Actions`, `dispatchers`, or `reducers`
- You can use with any UI framework like ReactJS, SvelteJS, or Vue
- ~~No serialization~~ You can get the current state as a JSON string (and load it back), but the instance doesn't care where you keep it.

### 1. Why did you choose that name?

```plaintext
I didn't. But I like it.
```

---

### 2. Does this need React or Redux?

```plaintext
Nope
```

This is a UI-agnostic library, hatched when I was learning React and (patterns from) Redux. The first implementation came directly from [(redux creator) Dan Abramov's egghead.io tutorial](https://egghead.io/courses/getting-started-with-redux "Getting started with Redux"), and was much heavier on Redux-style things. Later iterations became simpler, eventually evolving into the current version.

---

### 3. Can I use this in [React, Vue, Svelte ... ]?

```plaintext
Yes.
```

This is just a JS class. It can be restricted to [a single component](/readme-pages/USAGE.md#usage---examples), or used for an entire UI application, or even in a command line program. I have personally used it in NodeJS projects, as well as to pass data between a React App and JS Web Workers.

_No restrictions; only Javascript._

See [Use with frontend frameworks](#use-with-frontend-frameworks) for React, Vue and Svelte examples.

---

### 4. Why not just use redux?

```plaintext
Because this is

1. Smaller 
2. Simpler to learn
3. Simpler implement
```

- ~~Because _clearly_, Javascript needs MOAR solutions for solved problems.~~
- Not everyone needs redux. Not everyone needs _raphsducks_, either
- In fact, _not everyone needs state_.

Redux does a good deal more than _raphsducks_'s humble collection of lines. I wanted something lightweight with a pub/sub API.

---

### 5. Anything else I should know?

- Keep your state simple.
  - For example, put user info in one state, and user-created content (such as blog posts, or a shopping cart) in another. This keeps your updates zippy, and limits the number of subscribers to each state instance.
- Only subscribe when you need to.
  - Use `getState` to read and act upon state values. Subscribe when you need to respond to a state update (for example, changing a UI value, or triggering some other action).
- As with many JS offerings, I acknowledge that it _could be_ the result of thinking about a problem wrong: use at your discretion.

## Development

The core class remains a plain JS object, now with a single external dependency:

- In `v2`, the library added `rxjs`.
- In `v3`, `rxjs` was replaced with `ImmutableJS`

```bash
git clone https://github.com/JACK-COM/raphsducks.git && cd raphsducks && npm install
```

Run tests:

```bash
npm test
```

## Release notes
>
> - Version `1.X.X` simplifies the library and introduces breaking changes.
> If you're looking for the `0.X.X` documentation (I am _so sorry_), [look here](/README-v-0XX.md),
> - Version `1.1.X`
>   - Adds `typescript` support
>   - Adds new `subscribeOnce` function
> - Version `2.X.X`
>   - Introduces `rxjs` under the hood
>   - Updates `subscribeToKeys`
> - Version `3.X.X`
>   - Replaces `rxjs` with `immutablejs` for maximum profit
> - Version `4.X.X`
>   - Adds `hydrate`, and `serialize` takes a key list
>   - Tightens TypeScript types (see [Migrating from `v3x` to `v4x`](#migrating-from-v3x-to-v4x))
>
