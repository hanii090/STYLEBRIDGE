import time
from unittest.mock import MagicMock

class MockCollection:
    def __init__(self):
        self.call_count_update_one = 0
        self.call_count_bulk_write = 0

    def update_one(self, filter, update, upsert=False):
        self.call_count_update_one += 1
        time.sleep(0.005) # Simulate network/DB latency

    def bulk_write(self, operations):
        self.call_count_bulk_write += 1
        # Bulk write is usually O(1) network overhead + O(N) DB processing, but much faster than N separate calls
        time.sleep(0.01 + 0.0005 * len(operations))

collection = MockCollection()

products = [
    {
        "product_id": f"test_{i}",
        "name": f"Product {i}",
        "price": i * 10,
    }
    for i in range(100)
]

def benchmark_loop():
    collection.call_count_update_one = 0
    start = time.time()
    for product in products:
        collection.update_one(
            {"product_id": product["product_id"]},
            {"$set": product},
            upsert=True
        )
    end = time.time()
    return end - start

def benchmark_bulk():
    collection.call_count_bulk_write = 0
    start = time.time()
    from pymongo import UpdateOne
    operations = [
        UpdateOne(
            {"product_id": product["product_id"]},
            {"$set": product},
            upsert=True
        )
        for product in products
    ]
    if operations:
        collection.bulk_write(operations)
    end = time.time()
    return end - start

loop_time = benchmark_loop()
print(f"N+1 Loop Time (Simulated 100 products): {loop_time:.4f}s")

bulk_time = benchmark_bulk()
print(f"Bulk Write Time (Simulated 100 products): {bulk_time:.4f}s")
print(f"Improvement: {loop_time / bulk_time:.2f}x faster")
