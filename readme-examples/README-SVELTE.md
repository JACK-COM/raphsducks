# Using raphsducks with Svelte

Svelte components read stores with the `$store` syntax, as long as the store follows Svelte's store contract. The helper below wraps one key of a `raphsducks` store in a Svelte `readable` store, which follows that contract for you. It works in Svelte 3, 4 and 5.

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

## The `toReadable` helper

Copy this into your app (e.g. `lib/toReadable.ts`):

```ts
import { readable, type Readable } from "svelte/store";
import type { Store } from "@jackcom/raphsducks";

/** A Svelte readable store that tracks `store`'s value for `key`. */
export function toReadable<S, K extends keyof S>(store: Store<S>, key: K): Readable<S[K]> {
  return readable(store.getState()[key], (set) => {
    set(store.getState()[key]); // in case it changed before the first subscriber
    return store.subscribeToKeys((updates) => set(updates[key] as S[K]), [key]);
  });
}
```

Svelte subscribes when the first component reads the store, and unsubscribes from `todoStore` when the last one unmounts.

## Use it in a component

This component uses Svelte 5 syntax; in Svelte 3 or 4, write `on:click` instead of `onclick`.

```svelte
<script lang="ts">
  import { toReadable } from "./lib/toReadable";
  import { todoStore } from "./stores";

  const todos = toReadable(todoStore, "todos");

  function addTodo(title: string) {
    todoStore.todos([...todoStore.getState().todos, { title, done: false }]);
  }
</script>

<ul>
  {#each $todos as todo (todo.title)}
    <li>{todo.title}</li>
  {/each}
</ul>
<button onclick={() => addTodo("Pet the cat")}>Add</button>
```

Writes go through `todoStore`, and `$todos` follows in every component that reads it. Create each readable once (in a module, as above) and share it, rather than calling `toReadable` inside every component.
