/** Waits to start the work until the promise is first awaited */
export class LazyPromise<T> implements PromiseLike<T> {
  #state: { work: () => PromiseLike<T> } | { promise: PromiseLike<T> };

  constructor(work: () => PromiseLike<T>) {
    this.#state = { work };
  }

  // oxlint-disable-next-line unicorn/no-thenable -- this is intentionally thenable
  then<TResult1 = T, TResult2 = never>(
    resolve?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    reject?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    if ("work" in this.#state) {
      this.#state = { promise: this.#state.work() };
    }
    return this.#state.promise.then(resolve, reject);
  }
}
