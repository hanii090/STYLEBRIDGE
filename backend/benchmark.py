import asyncio
import time
import httpx

async def fetch_health(client):
    start = time.time()
    await client.get("http://127.0.0.1:8001/api/health")
    return time.time() - start

async def fetch_products(client):
    start = time.time()
    await client.get("http://127.0.0.1:8001/api/products?limit=100")
    return time.time() - start

async def run_benchmark():
    async with httpx.AsyncClient() as client:
        # Warmup
        await fetch_products(client)

        print("Running concurrent requests...")
        # Start a slow request and a fast request concurrently
        # To simulate blocking, we can hit products 10 times, and health 50 times

        start_time = time.time()

        products_tasks = [fetch_products(client) for _ in range(5)]
        health_tasks = [fetch_health(client) for _ in range(50)]

        # We start health tasks slightly after products tasks to ensure they overlap
        async def delayed_health():
            await asyncio.sleep(0.01)
            return await asyncio.gather(*health_tasks)

        products_res, health_res = await asyncio.gather(
            asyncio.gather(*products_tasks),
            delayed_health()
        )

        total_time = time.time() - start_time
        avg_health = sum(health_res) / len(health_res)
        max_health = max(health_res)

        print(f"Total time: {total_time:.4f}s")
        print(f"Average health check latency: {avg_health:.4f}s")
        print(f"Max health check latency: {max_health:.4f}s")

if __name__ == "__main__":
    asyncio.run(run_benchmark())
