import asyncio
import time
from unittest.mock import MagicMock

# Create a mock supabase client
class MockTable:
    def upsert(self, batch, on_conflict):
        class MockExecute:
            def execute(self):
                time.sleep(0.01) # Simulate network IO
                return True
        return MockExecute()

class MockSupabase:
    def table(self, name):
        return MockTable()

def _upsert_products_sync(sb, products) -> int:
    if not products:
        return 0
    batch_size = 100
    upserted = 0
    for i in range(0, len(products), batch_size):
        batch = products[i:i + batch_size]
        sb.table('products').upsert(batch, on_conflict='shopify_id,brand_id').execute()
        upserted += len(batch)
    return upserted

async def _upsert_products_async(sb, products) -> int:
    if not products:
        return 0
    batch_size = 100
    upserted = 0

    async def upsert_batch(batch):
        # We can run the sync execute in a thread to make it concurrent
        await asyncio.to_thread(lambda: sb.table('products').upsert(batch, on_conflict='shopify_id,brand_id').execute())
        return len(batch)

    tasks = []
    for i in range(0, len(products), batch_size):
        batch = products[i:i + batch_size]
        tasks.append(upsert_batch(batch))

    results = await asyncio.gather(*tasks)
    return sum(results)

async def main():
    sb = MockSupabase()
    products = [{"id": i} for i in range(1000)] # 10 batches

    start = time.time()
    await asyncio.to_thread(_upsert_products_sync, sb, products)
    sync_time = time.time() - start

    start = time.time()
    await _upsert_products_async(sb, products)
    async_time = time.time() - start

    print(f"Sync time: {sync_time:.3f}s")
    print(f"Async time: {async_time:.3f}s")
    print(f"Improvement: {(sync_time - async_time) / sync_time * 100:.1f}%")

if __name__ == "__main__":
    asyncio.run(main())
