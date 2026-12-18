# Using raphsducks with React

A `raphsducks` store lives outside React, so React needs to know when it changes. React's built-in `useSyncExternalStore` hook does exactly that, and the small hook below wraps it so a component reads one key of your state and re-renders only when that key changes.

- [Using raphsducks with React](#using-raphsducks-with-react)
  - [The `useStoreValue` hook](#the-usestorevalue-hook)
  - [Read state in a component](#read-state-in-a-component)
  - [Update state](#update-state)
  - [Without the hook: subscribe in `useEffect`](#without-the-hook-subscribe-in-useeffect)

The examples use these two stores:

```ts
// stores.ts
import createState from "@jackcom/raphsducks";

export type ToDo = { title: string; done: boolean };

export const userStore = createState({
  authenticated: false,
  email: null as string | null,
});

export const todoStore = createState({
  todos: [] as ToDo[],
  filter: "all" as "all" | "open" | "done",
});
```

## The `useStoreValue` hook

Copy this into your app (e.g. `hooks/useStoreValue.ts`). It needs React 18 or later.

```ts
import { useMemo, useSyncExternalStore } from "react";
import type { Store } from "@jackcom/raphsducks";

/** Returns `store`'s current value for `key`, and re-renders when it changes. */
export function useStoreValue<S, K extends keyof S>(store: Store<S>, key: K): S[K] {
  const source = useMemo(() => {
    let value = store.getState()[key];
    return {
      subscribe(onChange: () => void) {
        // Catch any update made between render and subscription.
        value = store.getState()[key];
        return store.subscribeToKeys((updates) => {
          value = updates[key] as S[K];
          onChange();
        }, [key]);
      },
      getSnapshot: () => value,
    };
  }, [store, key]);

  // The third argument serves server rendering, which reads the same store.
  return useSyncExternalStore(source.subscribe, source.getSnapshot, source.getSnapshot);
}
```

> [!WARNING]
> Don't pass `() => store.getState()[key]` straight to `useSyncExternalStore`. `getState()` returns a fresh copy every time, so React sees a "new" value on every check and re-renders forever. The hook above keeps one copy, and replaces it only when the store says `key` changed.

## Read state in a component

Call the hook once per key you need. The component re-renders when any of those keys change, and ignores updates to every other key.

```tsx
import { useStoreValue } from "./hooks/useStoreValue";
import { userStore } from "./stores";

export function LoginStatus() {
  const authenticated = useStoreValue(userStore, "authenticated");
  const email = useStoreValue(userStore, "email");

  if (!authenticated) return <button onClick={() => userStore.authenticated(true)}>Log in</button>;
  return <p>Signed in as {email}</p>;
}
```

Unsubscribing is automatic: React calls the unsubscribe function when the component unmounts.

## Update state

Updates don't need a hook. Call the store from any event handler, effect, or plain module:

```tsx
import { useStoreValue } from "./hooks/useStoreValue";
import { todoStore } from "./stores";

export function TodoList() {
  const todos = useStoreValue(todoStore, "todos");
  const addTodo = (title: string) =>
    todoStore.todos([...todoStore.getState().todos, { title, done: false }]);

  return (
    <>
      <ul>
        {todos.map((todo) => (
          <li key={todo.title}>{todo.title}</li>
        ))}
      </ul>
      <button onClick={() => addTodo("Pet the cat")}>Add</button>
    </>
  );
}
```

## Without the hook: subscribe in `useEffect`

If you'd rather not add a hook, subscribe in `useEffect` and copy what you need into component state. Return the unsubscribe function from the effect, so React cleans up when the component unmounts; otherwise every mount leaves a listener behind.

```tsx
import { useEffect, useState } from "react";
import { userStore } from "./stores";

export function Greeting() {
  const [email, setEmail] = useState(userStore.getState().email);

  useEffect(
    () => userStore.subscribeToKeys(({ email }) => setEmail(email ?? null), ["email"]),
    []
  );

  return <p>Hello, {email ?? "stranger"}</p>;
}
```
