import time
from pymongo import MongoClient

client = MongoClient("mongodb://127.0.0.1:27017", serverSelectionTimeoutMS=2000)
try:
    client.server_info()
except Exception as e:
    print("MongoDB not available")
    exit(0)

db = client["benchmark_db"]
collection = db["benchmark_collection"]

products = [
    {
        "product_id": f"test_{i}",
        "name": f"Product {i}",
        "price": i * 10,
    }
    for i in range(1000)
]

def benchmark_loop():
    collection.delete_many({})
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
    collection.delete_many({})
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
print(f"N+1 Loop Time: {loop_time:.4f}s")

bulk_time = benchmark_bulk()
print(f"Bulk Write Time: {bulk_time:.4f}s")
print(f"Improvement: {loop_time / bulk_time:.2f}x faster")
