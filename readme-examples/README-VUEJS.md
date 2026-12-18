# Using raphsducks with Vue 3

The composable below turns one key of a `raphsducks` store into a read-only Vue ref. Templates and computed values that use the ref update when that key changes, and the subscription ends when the component unmounts.

The example uses this store:

```ts
// stores.ts
import createState from "@jackcom/raphsducks";

export type ToDo = { title: string; done: boolean };

export const todoStore = createState({
  todos: [] as ToDo[],
  filter: "all" as "all" | "open" | "done",
});
```

## The `useStoreValue` composable

Put this in `composables/useStoreValue.ts`, or wherever your app keeps shared helpers:

```ts
import { onScopeDispose, shallowRef, type ShallowRef } from "vue";
import type { Store } from "@jackcom/raphsducks";

/** A read-only ref that tracks `store`'s value for `key`. Call it in `setup()`. */
export function useStoreValue<S, K extends keyof S>(
  store: Store<S>,
  key: K
): Readonly<ShallowRef<S[K]>> {
  const value = shallowRef(store.getState()[key]) as ShallowRef<S[K]>;
  const unsubscribe = store.subscribeToKeys((updates) => {
    value.value = updates[key] as S[K];
  }, [key]);

  onScopeDispose(unsubscribe);
  return value;
}
```

It uses `shallowRef` because each update hands over a fresh copy of the value; deep reactivity would only add cost.

## Use it in a component

```vue
<script setup lang="ts">
import { useStoreValue } from "./composables/useStoreValue";
import { todoStore } from "./stores";

const todos = useStoreValue(todoStore, "todos");

function addTodo(title: string) {
  todoStore.todos([...todoStore.getState().todos, { title, done: false }]);
}
</script>

<template>
  <ul>
    <li v-for="todo in todos" :key="todo.title">{{ todo.title }}</li>
  </ul>
  <button @click="addTodo(`Pet the cat (${todos.length + 1})`)">Add</button>
</template>
```

The ref is read-only: change state through the store (`todoStore.todos(...)`), and every component using that key updates.

> [!NOTE]
> You don't *need* to subscribe to a store in order to read from or write to it.
> Use `store.getState()` to read the current state at any time.
