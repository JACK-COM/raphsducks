/**  Initial state argument */
export type ApplicationState = {
  [k: string]: any | any[] | null;
};

/** A state instance; see `createState`. Defined beside the class it describes. */
export type { Store } from "./index";

/** Function for updating a state key */
export type StoreUpdaterFn<T> = { (value: T): void };

/** Receives the updated state and a list of keys */
export type ListenerFn<V> = { (state: V, updatedKeys: (keyof V)[]): void };

/** Unsubscribes a listener from the state */
export type Unsubscriber = { (): void };
