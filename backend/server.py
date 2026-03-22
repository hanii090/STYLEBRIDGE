# server.py - Zeba Fashion Backend with Pakistani Brand Scraper
import os
import re
import json
import asyncio
import hashlib
from datetime import datetime, timezone
from typing import Optional, List
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
import httpx
from bs4 import BeautifulSoup

# ── Configuration ─────────────────────────────────────────────────────────────
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "zeba_fashion")

try:
    client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=3000)
    client.server_info()  # Force connection check
    db = client[DB_NAME]
    products_collection = db["products"]
    brands_collection = db["brands"]
    # Create indexes
    products_collection.create_index("product_id", unique=True)
    products_collection.create_index("brand_id")
    products_collection.create_index("category")
    products_collection.create_index("scraped_at")
    print("[MongoDB] Connected successfully")
except Exception as e:
    print(f"[MongoDB] Not available ({e}). Running without product DB.")
    client = None
    db = None
    products_collection = None
    brands_collection = None

# ── Pakistani Fashion Brands Configuration ────────────────────────────────────
PAKISTANI_BRANDS = {
    "khaadi": {
        "name": "Khaadi",
        "base_url": "https://pk.khaadi.com",
        "categories": [
            {"path": "/ready-to-wear/women", "gender": "women"},
            {"path": "/ready-to-wear/men", "gender": "men"},
            {"path": "/unstitched/women", "gender": "women"},
        ],
        "logo": "https://pk.khaadi.com/media/logo/stores/1/khaadi-logo.svg"
    },
    "sapphire": {
        "name": "Sapphire",
        "base_url": "https://pk.sapphireonline.pk",
        "categories": [
            {"path": "/women/ready-to-wear", "gender": "women"},
            {"path": "/men/ready-to-wear", "gender": "men"},
        ],
        "logo": "https://pk.sapphireonline.pk/media/logo/stores/1/sapphire.svg"
    },
    "gul_ahmed": {
        "name": "Gul Ahmed",
        "base_url": "https://www.gulahmedshop.com",
        "categories": [
            {"path": "/women/ready-to-wear.html", "gender": "women"},
            {"path": "/men/ready-to-wear.html", "gender": "men"},
        ],
        "logo": "https://www.gulahmedshop.com/media/logo/stores/1/ideas-logo.png"
    },
    "alkaram": {
        "name": "Alkaram Studio",
        "base_url": "https://www.alkaramstudio.com",
        "categories": [
            {"path": "/women/ready-to-wear", "gender": "women"},
            {"path": "/men/ready-to-wear", "gender": "men"},
        ],
        "logo": "https://www.alkaramstudio.com/media/logo/stores/1/logo.png"
    },
    "limelight": {
        "name": "Limelight",
        "base_url": "https://www.limelight.pk",
        "categories": [
            {"path": "/pret", "gender": "women"},
            {"path": "/menswear", "gender": "men"},
        ],
        "logo": "https://www.limelight.pk/cdn/shop/files/Logo.svg"
    },
    "bonanza_satrangi": {
        "name": "Bonanza Satrangi",
        "base_url": "https://bonanzasatrangi.com",
        "categories": [
            {"path": "/collections/women-stitched", "gender": "women"},
            {"path": "/collections/men-stitched", "gender": "men"},
        ],
        "logo": "https://bonanzasatrangi.com/cdn/shop/files/logo.svg"
    },
    "nishat_linen": {
        "name": "Nishat Linen",
        "base_url": "https://nishatlinen.com",
        "categories": [
            {"path": "/collections/women-ready-to-wear", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
        "logo": "https://nishatlinen.com/cdn/shop/files/logo.svg"
    },
    "sana_safinaz": {
        "name": "Sana Safinaz",
        "base_url": "https://www.sanasafinaz.com",
        "categories": [
            {"path": "/collections/ready-to-wear", "gender": "women"},
        ],
        "logo": "https://www.sanasafinaz.com/cdn/shop/files/logo.svg"
    },
    "maria_b": {
        "name": "Maria.B",
        "base_url": "https://www.mariab.pk",
        "categories": [
            {"path": "/collections/ready-to-wear", "gender": "women"},
        ],
        "logo": "https://www.mariab.pk/cdn/shop/files/mariab-logo.svg"
    },
    "zellbury": {
        "name": "Zellbury",
        "base_url": "https://www.zellbury.com",
        "categories": [
            {"path": "/collections/stitched", "gender": "women"},
        ],
        "logo": "https://www.zellbury.com/cdn/shop/files/logo.svg"
    },
    "edenrobe": {
        "name": "Edenrobe",
        "base_url": "https://www.edenrobe.com",
        "categories": [
            {"path": "/collections/women", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
        "logo": "https://www.edenrobe.com/cdn/shop/files/logo.svg"
    },
    "outfitters": {
        "name": "Outfitters",
        "base_url": "https://outfitters.com.pk",
        "categories": [
            {"path": "/collections/women", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
        "logo": "https://outfitters.com.pk/cdn/shop/files/logo.svg"
    },
}

# ── Demo Products (Fallback when scraping fails) ──────────────────────────────
DEMO_PRODUCTS = [
    {
        "product_id": "demo_khaadi_001",
        "name": "Embroidered Lawn 3-Piece Suit",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "women",
        "price_pkr": 7990,
        "price_gbp": 22.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/k/j/kj240109-green-01.jpg"],
        "shop_url": "https://pk.khaadi.com/ready-to-wear/women",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid", "Summer"],
        "colors": ["Green", "White"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_khaadi_002",
        "name": "Digital Print Cotton Kurta",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "women",
        "price_pkr": 4990,
        "price_gbp": 14.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/k/k/kk24007-blue-01.jpg"],
        "shop_url": "https://pk.khaadi.com/ready-to-wear/women",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Blue"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_sapphire_001",
        "name": "Printed Cambric Suit",
        "brand_id": "sapphire",
        "brand_name": "Sapphire",
        "category": "women",
        "price_pkr": 6490,
        "price_gbp": 18.99,
        "images": ["https://pk.sapphireonline.pk/cdn/shop/products/01_1.jpg"],
        "shop_url": "https://pk.sapphireonline.pk/women/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Pink", "White"],
        "fabric": "Cambric",
    },
    {
        "product_id": "demo_gul_ahmed_001",
        "name": "Jacquard Embroidered Kameez",
        "brand_id": "gul_ahmed",
        "brand_name": "Gul Ahmed",
        "category": "women",
        "price_pkr": 8990,
        "price_gbp": 25.99,
        "images": ["https://www.gulahmedshop.com/media/catalog/product/w/g/wgs-32156_1.jpg"],
        "shop_url": "https://www.gulahmedshop.com/women/ready-to-wear.html",
        "in_stock": True,
        "occasion_tags": ["Formal", "Wedding", "Eid"],
        "colors": ["Maroon"],
        "fabric": "Jacquard",
    },
    {
        "product_id": "demo_alkaram_001",
        "name": "Printed Lawn 2-Piece",
        "brand_id": "alkaram",
        "brand_name": "Alkaram Studio",
        "category": "women",
        "price_pkr": 5490,
        "price_gbp": 15.99,
        "images": ["https://www.alkaramstudio.com/media/catalog/product/s/s/ss-04-24-blue-01.jpg"],
        "shop_url": "https://www.alkaramstudio.com/women/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Blue", "Yellow"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_maria_b_001",
        "name": "Luxury Chiffon Formal",
        "brand_id": "maria_b",
        "brand_name": "Maria.B",
        "category": "women",
        "price_pkr": 24990,
        "price_gbp": 72.99,
        "images": ["https://www.mariab.pk/cdn/shop/products/MPC-23-401-Wine-01.jpg"],
        "shop_url": "https://www.mariab.pk/collections/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Formal", "Wedding", "Party"],
        "colors": ["Wine", "Gold"],
        "fabric": "Chiffon",
    },
    {
        "product_id": "demo_sana_safinaz_001",
        "name": "Embroidered Silk Tunic",
        "brand_id": "sana_safinaz",
        "brand_name": "Sana Safinaz",
        "category": "women",
        "price_pkr": 12990,
        "price_gbp": 37.99,
        "images": ["https://www.sanasafinaz.com/cdn/shop/products/H231-003A-AG-01.jpg"],
        "shop_url": "https://www.sanasafinaz.com/collections/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Formal", "Eid", "Party"],
        "colors": ["Teal", "Gold"],
        "fabric": "Silk",
    },
    {
        "product_id": "demo_limelight_001",
        "name": "Cotton Net Kurti",
        "brand_id": "limelight",
        "brand_name": "Limelight",
        "category": "women",
        "price_pkr": 3490,
        "price_gbp": 9.99,
        "images": ["https://www.limelight.pk/cdn/shop/products/P4396-SLB-BLU-01.jpg"],
        "shop_url": "https://www.limelight.pk/pret",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Blue"],
        "fabric": "Cotton Net",
    },
    {
        "product_id": "demo_outfitters_001",
        "name": "Men's Kurta Pajama Set",
        "brand_id": "outfitters",
        "brand_name": "Outfitters",
        "category": "men",
        "price_pkr": 5990,
        "price_gbp": 17.99,
        "images": ["https://outfitters.com.pk/cdn/shop/products/F0435106-213-01.jpg"],
        "shop_url": "https://outfitters.com.pk/collections/men",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid"],
        "colors": ["White"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_edenrobe_001",
        "name": "Embroidered Kameez Shalwar",
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "category": "men",
        "price_pkr": 7990,
        "price_gbp": 22.99,
        "images": ["https://www.edenrobe.com/cdn/shop/products/EMTKS23-70235-NVY-01.jpg"],
        "shop_url": "https://www.edenrobe.com/collections/men",
        "in_stock": True,
        "occasion_tags": ["Formal", "Eid", "Wedding"],
        "colors": ["Navy"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_bonanza_001",
        "name": "Printed Lawn 3-Piece",
        "brand_id": "bonanza_satrangi",
        "brand_name": "Bonanza Satrangi",
        "category": "women",
        "price_pkr": 4290,
        "price_gbp": 12.99,
        "images": ["https://bonanzasatrangi.com/cdn/shop/products/D2341L-MNT-01.jpg"],
        "shop_url": "https://bonanzasatrangi.com/collections/women-stitched",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Mint"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_nishat_001",
        "name": "Digital Printed Kurta",
        "brand_id": "nishat_linen",
        "brand_name": "Nishat Linen",
        "category": "women",
        "price_pkr": 3990,
        "price_gbp": 11.99,
        "images": ["https://nishatlinen.com/cdn/shop/products/42401143-Pink-01.jpg"],
        "shop_url": "https://nishatlinen.com/collections/women-ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Pink"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_zellbury_001",
        "name": "Embroidered Lawn Suit",
        "brand_id": "zellbury",
        "brand_name": "Zellbury",
        "category": "women",
        "price_pkr": 3290,
        "price_gbp": 9.99,
        "images": ["https://www.zellbury.com/cdn/shop/products/WPS24-05-Coral-01.jpg"],
        "shop_url": "https://www.zellbury.com/collections/stitched",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Coral"],
        "fabric": "Lawn",
    },
    # Additional products for variety
    {
        "product_id": "demo_khaadi_003",
        "name": "Embroidered Chiffon Formal",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "women",
        "price_pkr": 15990,
        "price_gbp": 45.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/placeholder/default/placeholder_1.jpg"],
        "shop_url": "https://pk.khaadi.com/ready-to-wear/women",
        "in_stock": True,
        "occasion_tags": ["Formal", "Wedding", "Party"],
        "colors": ["Maroon", "Gold"],
        "fabric": "Chiffon",
    },
    {
        "product_id": "demo_sapphire_002",
        "name": "Silk Embroidered Kurta",
        "brand_id": "sapphire",
        "brand_name": "Sapphire",
        "category": "women",
        "price_pkr": 8990,
        "price_gbp": 25.99,
        "images": ["https://pk.sapphireonline.pk/cdn/shop/products/01_2.jpg"],
        "shop_url": "https://pk.sapphireonline.pk/women/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Formal", "Eid"],
        "colors": ["Navy", "Silver"],
        "fabric": "Silk",
    },
    {
        "product_id": "demo_maria_b_002",
        "name": "Cotton Silk Party Wear",
        "brand_id": "maria_b",
        "brand_name": "Maria.B",
        "category": "women",
        "price_pkr": 18990,
        "price_gbp": 54.99,
        "images": ["https://www.mariab.pk/cdn/shop/products/MPC-23-402-Teal-01.jpg"],
        "shop_url": "https://www.mariab.pk/collections/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Party", "Formal", "Eid"],
        "colors": ["Teal", "Gold"],
        "fabric": "Cotton Silk",
    },
    {
        "product_id": "demo_gul_ahmed_002",
        "name": "Printed Lawn 2-Piece",
        "brand_id": "gul_ahmed",
        "brand_name": "Gul Ahmed",
        "category": "women",
        "price_pkr": 4990,
        "price_gbp": 14.99,
        "images": ["https://www.gulahmedshop.com/media/catalog/product/w/g/wgs-32157_1.jpg"],
        "shop_url": "https://www.gulahmedshop.com/women/ready-to-wear.html",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Yellow", "Green"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_alkaram_002",
        "name": "Digital Print Kurta",
        "brand_id": "alkaram",
        "brand_name": "Alkaram Studio",
        "category": "women",
        "price_pkr": 3990,
        "price_gbp": 11.99,
        "images": ["https://www.alkaramstudio.com/media/catalog/product/s/s/ss-04-24-pink-01.jpg"],
        "shop_url": "https://www.alkaramstudio.com/women/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Pink"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_sana_safinaz_002",
        "name": "Organza Formal Collection",
        "brand_id": "sana_safinaz",
        "brand_name": "Sana Safinaz",
        "category": "women",
        "price_pkr": 22990,
        "price_gbp": 65.99,
        "images": ["https://www.sanasafinaz.com/cdn/shop/products/H231-004A-AG-01.jpg"],
        "shop_url": "https://www.sanasafinaz.com/collections/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Wedding", "Formal", "Party"],
        "colors": ["Ivory", "Gold"],
        "fabric": "Organza",
    },
    {
        "product_id": "demo_limelight_002",
        "name": "Embroidered Lawn Top",
        "brand_id": "limelight",
        "brand_name": "Limelight",
        "category": "women",
        "price_pkr": 2990,
        "price_gbp": 8.99,
        "images": ["https://www.limelight.pk/cdn/shop/products/P4397-SLB-GRN-01.jpg"],
        "shop_url": "https://www.limelight.pk/pret",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Green"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_outfitters_002",
        "name": "Cotton Kurta Shalwar",
        "brand_id": "outfitters",
        "brand_name": "Outfitters",
        "category": "men",
        "price_pkr": 4990,
        "price_gbp": 14.99,
        "images": ["https://outfitters.com.pk/cdn/shop/products/F0435107-214-01.jpg"],
        "shop_url": "https://outfitters.com.pk/collections/men",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid"],
        "colors": ["Beige"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_edenrobe_002",
        "name": "Formal Waistcoat Set",
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "category": "men",
        "price_pkr": 12990,
        "price_gbp": 37.99,
        "images": ["https://www.edenrobe.com/cdn/shop/products/EMTKS23-70236-BLK-01.jpg"],
        "shop_url": "https://www.edenrobe.com/collections/men",
        "in_stock": True,
        "occasion_tags": ["Formal", "Wedding", "Eid"],
        "colors": ["Black", "Gold"],
        "fabric": "Blended",
    },
    {
        "product_id": "demo_bonanza_002",
        "name": "Cambric 3-Piece Suit",
        "brand_id": "bonanza_satrangi",
        "brand_name": "Bonanza Satrangi",
        "category": "women",
        "price_pkr": 5290,
        "price_gbp": 15.99,
        "images": ["https://bonanzasatrangi.com/cdn/shop/products/D2342L-BLU-01.jpg"],
        "shop_url": "https://bonanzasatrangi.com/collections/women-stitched",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Blue"],
        "fabric": "Cambric",
    },
    {
        "product_id": "demo_nishat_002",
        "name": "Embroidered Lawn 3-Piece",
        "brand_id": "nishat_linen",
        "brand_name": "Nishat Linen",
        "category": "women",
        "price_pkr": 6990,
        "price_gbp": 19.99,
        "images": ["https://nishatlinen.com/cdn/shop/products/42401144-Grn-01.jpg"],
        "shop_url": "https://nishatlinen.com/collections/women-ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer", "Eid"],
        "colors": ["Green", "White"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_zellbury_002",
        "name": "Printed Kurti",
        "brand_id": "zellbury",
        "brand_name": "Zellbury",
        "category": "women",
        "price_pkr": 1990,
        "price_gbp": 5.99,
        "images": ["https://www.zellbury.com/cdn/shop/products/WPS24-06-Ylw-01.jpg"],
        "shop_url": "https://www.zellbury.com/collections/stitched",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Yellow"],
        "fabric": "Cotton",
    },
    # ── Men's Products ────────────────────────────────────────────────────────
    {
        "product_id": "demo_edenrobe_m003",
        "name": "Men's Coffee Brown Kurta Shalwar",
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "category": "men",
        "price_pkr": 7992,
        "price_gbp": 22.99,
        "images": ["https://cdn.shopify.com/s/files/1/0841/3796/7889/files/EMTKS6-41249_9_thumbnail.webp?v=1773644195"],
        "shop_url": "https://edenrobe.com/products/mens-coffee-brown-kurta-shalwar-emtks6-41249",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid", "Friday Prayer"],
        "colors": ["Brown"],
        "fabric": "Blended",
    },
    {
        "product_id": "demo_edenrobe_m004",
        "name": "Men's Cream Shalwar Kameez",
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "category": "men",
        "price_pkr": 8793,
        "price_gbp": 24.99,
        "images": ["https://cdn.shopify.com/s/files/1/0841/3796/7889/files/EMTKS5-41202_1.webp"],
        "shop_url": "https://edenrobe.com/products/mens-cream-kurta-shalwar-emtks5-41202",
        "in_stock": True,
        "occasion_tags": ["Eid", "Formal", "Friday Prayer"],
        "colors": ["Cream"],
        "fabric": "Wash & Wear",
    },
    {
        "product_id": "demo_edenrobe_m005",
        "name": "Men's Brown Shalwar Kameez",
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "category": "men",
        "price_pkr": 7992,
        "price_gbp": 22.99,
        "images": ["https://cdn.shopify.com/s/files/1/0841/3796/7889/files/EMTKS5-41211_1.webp"],
        "shop_url": "https://edenrobe.com/products/mens-brown-kurta-shalwar-emtks5-41211",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid"],
        "colors": ["Brown"],
        "fabric": "Blended",
    },
    {
        "product_id": "demo_outfitters_m003",
        "name": "Men's Cotton Kurta - Olive Green",
        "brand_id": "outfitters",
        "brand_name": "Outfitters",
        "category": "men",
        "price_pkr": 3490,
        "price_gbp": 9.99,
        "images": ["https://cdn.shopify.com/s/files/1/0510/7834/9806/products/F0435106-213-01_540x.jpg"],
        "shop_url": "https://outfitters.com.pk/collections/men-ethnic-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Olive"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_outfitters_m004",
        "name": "Men's White Kurta Pajama Set",
        "brand_id": "outfitters",
        "brand_name": "Outfitters",
        "category": "men",
        "price_pkr": 5990,
        "price_gbp": 16.99,
        "images": ["https://cdn.shopify.com/s/files/1/0510/7834/9806/products/F0435107-214-01_540x.jpg"],
        "shop_url": "https://outfitters.com.pk/collections/men-ethnic-wear",
        "in_stock": True,
        "occasion_tags": ["Eid", "Formal", "Friday Prayer"],
        "colors": ["White"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_khaadi_m001",
        "name": "Men's Embroidered Kameez Shalwar - Off White",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "men",
        "price_pkr": 6990,
        "price_gbp": 19.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/k/m/km240201-white-01.jpg"],
        "shop_url": "https://pk.khaadi.com/men/kameez-shalwar.html",
        "in_stock": True,
        "occasion_tags": ["Eid", "Formal", "Wedding"],
        "colors": ["Off White", "Gold"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_khaadi_m002",
        "name": "Men's Printed Kurta - Navy",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "men",
        "price_pkr": 4490,
        "price_gbp": 12.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/k/m/km240103-navy-01.jpg"],
        "shop_url": "https://pk.khaadi.com/men/kurta.html",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Navy"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_gul_ahmed_m001",
        "name": "Men's Wash & Wear Suit - Grey",
        "brand_id": "gul_ahmed",
        "brand_name": "Gul Ahmed",
        "category": "men",
        "price_pkr": 6490,
        "price_gbp": 18.99,
        "images": ["https://www.gulahmedshop.com/media/catalog/product/m/k/mksp-32028_1_.jpg"],
        "shop_url": "https://www.gulahmedshop.com/men/ready-to-wear.html",
        "in_stock": True,
        "occasion_tags": ["Office", "Casual", "Friday Prayer"],
        "colors": ["Grey"],
        "fabric": "Wash & Wear",
    },
    {
        "product_id": "demo_gul_ahmed_m002",
        "name": "Men's Embroidered Kurta - White",
        "brand_id": "gul_ahmed",
        "brand_name": "Gul Ahmed",
        "category": "men",
        "price_pkr": 7990,
        "price_gbp": 22.99,
        "images": ["https://www.gulahmedshop.com/media/catalog/product/m/k/mkse-32015_1_.jpg"],
        "shop_url": "https://www.gulahmedshop.com/men/ready-to-wear.html",
        "in_stock": True,
        "occasion_tags": ["Eid", "Formal", "Wedding"],
        "colors": ["White"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_sapphire_m001",
        "name": "Men's Textured Kameez Shalwar - Charcoal",
        "brand_id": "sapphire",
        "brand_name": "Sapphire",
        "category": "men",
        "price_pkr": 5490,
        "price_gbp": 15.99,
        "images": ["https://cdn.shopify.com/s/files/1/0098/1374/4553/products/SMKS-0014-CHR-01_540x.jpg"],
        "shop_url": "https://pk.sapphireonline.pk/products/mens-textured-kameez-shalwar-charcoal",
        "in_stock": True,
        "occasion_tags": ["Office", "Casual"],
        "colors": ["Charcoal"],
        "fabric": "Blended",
    },
    {
        "product_id": "demo_nishat_m001",
        "name": "Men's Linen Kurta Shalwar - Olive",
        "brand_id": "nishat_linen",
        "brand_name": "Nishat Linen",
        "category": "men",
        "price_pkr": 5990,
        "price_gbp": 17.99,
        "images": ["https://nishatlinen.com/cdn/shop/products/42301058-Olv-01_540x.jpg"],
        "shop_url": "https://nishatlinen.com/collections/men",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid", "Office"],
        "colors": ["Olive"],
        "fabric": "Linen",
    },
    {
        "product_id": "demo_bonanza_m001",
        "name": "Men's Embroidered Kameez Shalwar - Sky Blue",
        "brand_id": "bonanza_satrangi",
        "brand_name": "Bonanza Satrangi",
        "category": "men",
        "price_pkr": 4290,
        "price_gbp": 12.99,
        "images": ["https://bonanzasatrangi.com/cdn/shop/products/ME6205-S-BLUE-01_540x.jpg"],
        "shop_url": "https://bonanzasatrangi.com/collections/men-stitched",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer", "Eid"],
        "colors": ["Sky Blue"],
        "fabric": "Cotton",
    },
]

# ── Pydantic Models ───────────────────────────────────────────────────────────
class ProductResponse(BaseModel):
    id: str
    name: str
    brand_id: str
    brand_name: str
    category: str
    price_pkr: Optional[float] = None
    price_gbp: Optional[float] = None
    images: List[str]
    shop_url: str
    in_stock: bool = True
    occasion_tags: List[str] = []
    colors: List[str] = []
    fabric: Optional[str] = None

class ProductListResponse(BaseModel):
    products: List[ProductResponse]
    total: int
    page: int
    limit: int

class BrandResponse(BaseModel):
    id: str
    name: str
    logo: Optional[str] = None
    product_count: int = 0

# ── Scraper Functions ─────────────────────────────────────────────────────────
async def scrape_shopify_store(brand_id: str, brand_config: dict, category: dict) -> List[dict]:
    """Scrape products from Shopify-based stores (most Pakistani brands use Shopify)"""
    products = []
    url = f"{brand_config['base_url']}{category['path']}"
    
    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            # Try JSON endpoint first (Shopify stores often have this)
            json_url = f"{url}.json" if not url.endswith('.json') else url
            
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept": "application/json, text/html",
            }
            
            response = await client.get(json_url, headers=headers)
            
            if response.status_code == 200:
                try:
                    data = response.json()
                    if "products" in data:
                        for p in data["products"][:20]:  # Limit to 20 per category
                            images = [img.get("src", "") for img in p.get("images", [])[:3]]
                            variant = p.get("variants", [{}])[0]
                            price = float(variant.get("price", 0))
                            
                            products.append({
                                "product_id": f"{brand_id}_{p.get('id', '')}",
                                "name": p.get("title", ""),
                                "brand_id": brand_id,
                                "brand_name": brand_config["name"],
                                "category": category["gender"],
                                "price_pkr": price,
                                "price_gbp": round(price / 350, 2) if price else None,
                                "images": images,
                                "shop_url": f"{brand_config['base_url']}/products/{p.get('handle', '')}",
                                "in_stock": variant.get("available", True),
                                "occasion_tags": p.get("tags", [])[:5] if isinstance(p.get("tags"), list) else [],
                                "colors": [],
                                "fabric": None,
                                "scraped_at": datetime.now(timezone.utc),
                            })
                except json.JSONDecodeError:
                    pass
            
            # If JSON didn't work, try HTML scraping
            if not products:
                response = await client.get(url, headers=headers)
                if response.status_code == 200:
                    soup = BeautifulSoup(response.text, "lxml")
                    
                    # Common Shopify product card selectors
                    product_cards = soup.select(".product-card, .product-item, .grid-product, [data-product-card]")
                    
                    for card in product_cards[:20]:
                        try:
                            name_el = card.select_one(".product-card__title, .product-title, h3, h4")
                            price_el = card.select_one(".price, .product-price, [data-price]")
                            img_el = card.select_one("img")
                            link_el = card.select_one("a")
                            
                            if name_el:
                                name = name_el.get_text(strip=True)
                                price_text = price_el.get_text(strip=True) if price_el else "0"
                                price = float(re.sub(r"[^\d.]", "", price_text) or 0)
                                image = img_el.get("src", "") if img_el else ""
                                link = link_el.get("href", "") if link_el else ""
                                
                                if not link.startswith("http"):
                                    link = f"{brand_config['base_url']}{link}"
                                if not image.startswith("http"):
                                    image = f"https:{image}" if image.startswith("//") else f"{brand_config['base_url']}{image}"
                                
                                product_id = hashlib.md5(f"{brand_id}_{name}_{link}".encode()).hexdigest()[:12]
                                
                                products.append({
                                    "product_id": f"{brand_id}_{product_id}",
                                    "name": name,
                                    "brand_id": brand_id,
                                    "brand_name": brand_config["name"],
                                    "category": category["gender"],
                                    "price_pkr": price,
                                    "price_gbp": round(price / 350, 2) if price else None,
                                    "images": [image] if image else [],
                                    "shop_url": link,
                                    "in_stock": True,
                                    "occasion_tags": [],
                                    "colors": [],
                                    "fabric": None,
                                    "scraped_at": datetime.now(timezone.utc),
                                })
                        except Exception as e:
                            print(f"Error parsing product card: {e}")
                            continue
                            
    except Exception as e:
        print(f"Error scraping {brand_id}: {e}")
    
    return products

async def run_scraper():
    """Run full scraper for all brands"""
    print("Starting Pakistani fashion scraper...")
    total_products = 0
    
    for brand_id, brand_config in PAKISTANI_BRANDS.items():
        print(f"Scraping {brand_config['name']}...")
        
        for category in brand_config["categories"]:
            try:
                products = await scrape_shopify_store(brand_id, brand_config, category)
                
                for product in products:
                    try:
                        products_collection.update_one(
                            {"product_id": product["product_id"]},
                            {"$set": product},
                            upsert=True
                        )
                        total_products += 1
                    except Exception as e:
                        print(f"Error saving product: {e}")
                        
                print(f"  {category['path']}: {len(products)} products")
                await asyncio.sleep(1)  # Rate limiting
                
            except Exception as e:
                print(f"  Error with {category['path']}: {e}")
    
    print(f"Scraping complete. Total products: {total_products}")
    return total_products

def seed_demo_products():
    """Seed demo products if database is empty"""
    if products_collection is None:
        print("[Seed] Skipped — MongoDB not available")
        return
    count = products_collection.count_documents({})
    if count == 0:
        print("Seeding demo products...")
        for product in DEMO_PRODUCTS:
            product["scraped_at"] = datetime.now(timezone.utc)
            products_collection.update_one(
                {"product_id": product["product_id"]},
                {"$set": product},
                upsert=True
            )
        print(f"Seeded {len(DEMO_PRODUCTS)} demo products")

# ── App Lifecycle ─────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    seed_demo_products()
    yield
    # Shutdown
    if client:
        client.close()

app = FastAPI(title="Zeba Fashion API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── API Routes ────────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/products", response_model=ProductListResponse)
async def get_products(
    q: Optional[str] = None,
    brand_id: Optional[str] = None,
    category: Optional[str] = None,
    gender: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    page: int = 1,
    limit: int = 20,
):
    """Get products with filtering"""
    query = {"in_stock": True}
    
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"brand_name": {"$regex": q, "$options": "i"}},
            {"occasion_tags": {"$regex": q, "$options": "i"}},
        ]
    
    if brand_id:
        query["brand_id"] = brand_id
    
    if category or gender:
        query["category"] = category or gender
    
    if min_price:
        query["price_pkr"] = {"$gte": min_price}
    if max_price:
        query.setdefault("price_pkr", {})["$lte"] = max_price
    
    if products_collection is None:
        return ProductListResponse(products=[], total=0, page=page, limit=limit)
    
    skip = (page - 1) * limit
    
    loop = asyncio.get_event_loop()

    def fetch_data():
        cursor = products_collection.find(query, {"_id": 0}).sort("scraped_at", -1).skip(skip).limit(limit)
        return list(cursor)

    def fetch_total():
        return products_collection.count_documents(query)

    products, total = await asyncio.gather(
        loop.run_in_executor(None, fetch_data),
        loop.run_in_executor(None, fetch_total)
    )
    
    return ProductListResponse(
        products=[ProductResponse(id=p.get("product_id", ""), **{k: v for k, v in p.items() if k != "product_id" and k != "scraped_at"}) for p in products],
        total=total,
        page=page,
        limit=limit,
    )

@app.get("/api/brands")
async def get_brands():
    """Get all brands with product counts"""
    if products_collection is None:
        return {"brands": []}
    pipeline = [
        {"$group": {"_id": "$brand_id", "brand_name": {"$first": "$brand_name"}, "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    results = list(products_collection.aggregate(pipeline))
    
    brands = []
    for r in results:
        brand_id = r["_id"]
        config = PAKISTANI_BRANDS.get(brand_id, {})
        brands.append(BrandResponse(
            id=brand_id,
            name=r["brand_name"],
            logo=config.get("logo"),
            product_count=r["count"],
        ))
    
    return {"brands": brands}

@app.post("/api/scraper/run")
async def trigger_scraper(background_tasks: BackgroundTasks):
    """Trigger a full scrape of all brands"""
    background_tasks.add_task(run_scraper)
    return {"message": "Scraper started in background", "status": "running"}

@app.get("/api/scraper/status")
async def scraper_status():
    """Get scraper status and product counts"""
    if products_collection is None:
        return {"total_products": 0, "by_brand": {}, "last_scrape": None}
    total = products_collection.count_documents({})
    by_brand = list(products_collection.aggregate([
        {"$group": {"_id": "$brand_id", "count": {"$sum": 1}}},
    ]))
    
    return {
        "total_products": total,
        "by_brand": {r["_id"]: r["count"] for r in by_brand},
        "last_scrape": products_collection.find_one(sort=[("scraped_at", -1)], projection={"scraped_at": 1, "_id": 0}),
    }

# ── Virtual Try-On API ────────────────────────────────────────────────────────

FAL_KEY = os.environ.get("FAL_KEY", "")
TOGETHER_API_KEY = os.environ.get("TOGETHER_API_KEY", "")

class TryOnRequest(BaseModel):
    user_photo_base64: str
    outfit_image_base64: str

class TryOnResponse(BaseModel):
    success: bool
    generated_image_base64: str = ""
    generated_image_url: Optional[str] = None
    match_assessment: str = ""
    error: Optional[str] = None

async def upload_to_fal_storage(base64_data: str) -> str:
    """Upload base64 image to FAL storage and return URL using fal.ai upload endpoint"""
    import base64 as b64_module
    import io
    
    # Decode base64 to binary
    binary_data = b64_module.b64decode(base64_data)
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        # Use the v3 CDN upload endpoint
        headers = {
            "Authorization": f"Key {FAL_KEY}",
            "Content-Type": "image/jpeg",
        }
        
        resp = await client.put(
            f"https://v3.fal.media/files/upload/{hash(base64_data[:100])}.jpg",
            content=binary_data,
            headers=headers,
        )
        
        if resp.status_code in [200, 201]:
            data = resp.json()
            return data.get("url", "")
        
        # If direct upload fails, return as data URI (FAL accepts this for some models)
        return f"data:image/jpeg;base64,{base64_data}"

async def call_fal_virtual_tryon(user_b64: str, outfit_b64: str) -> dict:
    """Call FAL.AI virtual try-on API by uploading images to Cloudinary first"""
    if not FAL_KEY:
        return {"image": None, "error": "FAL_KEY not configured"}
    
    try:
        import cloudinary
        import cloudinary.uploader
        import base64 as b64_module
        import uuid
        
        # Configure Cloudinary
        cloudinary_url = os.environ.get("CLOUDINARY_URL", "")
        if not cloudinary_url:
            return {"image": None, "error": "CLOUDINARY_URL not configured"}
        
        print("[TryOn] Uploading images to Cloudinary...")
        
        # Clean base64 strings
        def clean_b64(b64_str: str) -> str:
            b64_clean = b64_str.strip()
            if "," in b64_clean:
                b64_clean = b64_clean.split(",")[1]
            # Fix padding
            padding = 4 - (len(b64_clean) % 4)
            if padding != 4:
                b64_clean += "=" * padding
            return b64_clean
        
        user_clean = clean_b64(user_b64)
        outfit_clean = clean_b64(outfit_b64)
        
        # Upload to Cloudinary
        try:
            user_result = cloudinary.uploader.upload(
                f"data:image/jpeg;base64,{user_clean}",
                folder="zeba_tryon",
                public_id=f"user_{uuid.uuid4().hex[:8]}",
                resource_type="image"
            )
            user_url = user_result.get("secure_url")
            print(f"[TryOn] User image uploaded: {user_url[:60]}...")
            
            outfit_result = cloudinary.uploader.upload(
                f"data:image/jpeg;base64,{outfit_clean}",
                folder="zeba_tryon",
                public_id=f"outfit_{uuid.uuid4().hex[:8]}",
                resource_type="image"
            )
            outfit_url = outfit_result.get("secure_url")
            print(f"[TryOn] Outfit image uploaded: {outfit_url[:60]}...")
        except Exception as upload_err:
            print(f"[TryOn] Cloudinary upload failed: {upload_err}")
            return {"image": None, "error": f"Image upload failed: {str(upload_err)}"}
        
        # Call FAL.AI with URLs
        print("[FAL] Calling FAL API with Cloudinary URLs...")
        async with httpx.AsyncClient(timeout=180.0) as client:
            headers = {
                "Authorization": f"Key {FAL_KEY}",
                "Content-Type": "application/json",
            }
            
            resp = await client.post(
                "https://fal.run/fal-ai/fashn/tryon/v1.6",
                headers=headers,
                json={
                    "model_image": user_url,
                    "garment_image": outfit_url,
                    "category": "auto",
                    "nsfw_filter": True,
                    "guidance_scale": 2.0,
                    "num_images": 1,
                },
            )
            
            if resp.status_code == 200:
                result = resp.json()
                print(f"[FAL] Response: {str(result)[:200]}")
                
                # Get image from result
                image_url = None
                if result.get("image"):
                    image_url = result["image"].get("url") if isinstance(result["image"], dict) else result["image"]
                elif result.get("images") and len(result["images"]) > 0:
                    image_url = result["images"][0].get("url") if isinstance(result["images"][0], dict) else result["images"][0]
                
                if image_url:
                    print(f"[FAL] ✅ Success! Result URL: {image_url[:60]}...")
                    # Download image and convert to base64 for frontend
                    try:
                        import base64 as b64_module
                        async with httpx.AsyncClient(timeout=30.0) as dl_client:
                            img_resp = await dl_client.get(image_url)
                            if img_resp.status_code == 200:
                                img_b64 = b64_module.b64encode(img_resp.content).decode("utf-8")
                                print(f"[FAL] Downloaded and encoded: {len(img_b64)//1024}KB")
                                return {"image": img_b64, "image_url": image_url, "error": None}
                            else:
                                print(f"[FAL] Download failed: {img_resp.status_code}")
                                return {"image": image_url, "image_url": image_url, "error": None}
                    except Exception as dl_err:
                        print(f"[FAL] Download error: {dl_err}, returning URL")
                        return {"image": image_url, "image_url": image_url, "error": None}
                
                return {"image": None, "error": "No image URL in response"}
            
            error_text = resp.text[:500]
            print(f"[FAL] Error {resp.status_code}: {error_text}")
            return {"image": None, "error": f"FAL error {resp.status_code}: {error_text[:200]}"}
            
    except Exception as e:
        print(f"[FAL] Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"image": None, "error": str(e)}

async def call_together_ai_fallback() -> dict:
    """Together AI fallback (text-to-image only)"""
    if not TOGETHER_API_KEY:
        return {"image": None, "error": "TOGETHER_API_KEY not configured"}
    
    try:
        prompt = (
            "A photorealistic full-body fashion photograph of a South Asian person wearing a beautiful "
            "traditional Pakistani outfit (shalwar kameez or kurta), standing in a natural elegant pose, "
            "studio lighting, high quality fashion photography, no text, no watermark, clean background."
        )
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://api.together.ai/v1/images/generations",
                headers={
                    "Authorization": f"Bearer {TOGETHER_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "black-forest-labs/FLUX.1-schnell",
                    "prompt": prompt,
                    "response_format": "b64_json",
                    "width": 768,
                    "height": 1024,
                    "steps": 4,
                    "n": 1,
                },
            )
            
            if resp.status_code != 200:
                print(f"[Together] Error {resp.status_code}: {resp.text[:300]}")
                return {"image": None, "error": f"Together AI error: {resp.status_code}"}
            
            data = resp.json()
            if data.get("data") and len(data["data"]) > 0:
                img_b64 = data["data"][0].get("b64_json", "")
                if img_b64:
                    print(f"[Together] ✅ Image generated ({len(img_b64) // 1024}KB)")
                    return {"image": img_b64, "error": None}
            
            return {"image": None, "error": "No image in Together AI response"}
            
    except Exception as e:
        print(f"[Together] Error: {str(e)}")
        return {"image": None, "error": str(e)}

@app.post("/api/tryon/generate", response_model=TryOnResponse)
async def generate_tryon(request: TryOnRequest):
    """Generate virtual try-on image using FAL.AI only (no fallback)"""
    
    # Clean base64 data
    user_b64 = request.user_photo_base64
    outfit_b64 = request.outfit_image_base64
    
    if "," in user_b64:
        user_b64 = user_b64.split(",")[1]
    if "," in outfit_b64:
        outfit_b64 = outfit_b64.split(",")[1]
    
    print(f"[TryOn] Processing: user={len(user_b64)//1024}KB, outfit={len(outfit_b64)//1024}KB")
    
    # Use FAL.AI only for real virtual try-on
    result = await call_fal_virtual_tryon(user_b64, outfit_b64)
    
    if result.get("image") or result.get("image_url"):
        return TryOnResponse(
            success=True,
            generated_image_base64=result.get("image", ""),
            generated_image_url=result.get("image_url"),
            match_assessment="Here's how you'd look in that outfit! Your features are preserved perfectly.",
        )
    
    return TryOnResponse(
        success=False,
        generated_image_base64="",
        generated_image_url=None,
        match_assessment="We couldn't generate the try-on image. Please ensure you upload a clear full-body photo.",
        error=result.get("error", "Generation failed"),
    )

# ── AI Chat & Features API ────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    messages: List[dict]
    context: Optional[str] = None
    gender: Optional[str] = None

class ChatResponse(BaseModel):
    success: bool
    message: str = ""
    error: Optional[str] = None

class ExploreTranslationsResponse(BaseModel):
    translations: List[dict]

class OutfitGenerateRequest(BaseModel):
    prompt: str
    style: Optional[str] = None
    gender: Optional[str] = None

class OutfitGenerateResponse(BaseModel):
    success: bool
    suggestions: List[dict] = []
    error: Optional[str] = None

async def call_together_chat(messages: List[dict], system_prompt: str = "") -> dict:
    """Call Together AI for chat completions"""
    if not TOGETHER_API_KEY:
        return {"message": None, "error": "TOGETHER_API_KEY not configured"}
    
    try:
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://api.together.ai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {TOGETHER_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
                    "messages": full_messages,
                    "max_tokens": 1024,
                    "temperature": 0.7,
                },
            )
            
            if resp.status_code != 200:
                print(f"[Together Chat] Error {resp.status_code}: {resp.text[:300]}")
                return {"message": None, "error": f"Together AI error: {resp.status_code}"}
            
            data = resp.json()
            if data.get("choices") and len(data["choices"]) > 0:
                message = data["choices"][0].get("message", {}).get("content", "")
                return {"message": message, "error": None}
            
            return {"message": None, "error": "No response from Together AI"}
            
    except Exception as e:
        print(f"[Together Chat] Error: {str(e)}")
        return {"message": None, "error": str(e)}

@app.post("/api/ai/chat", response_model=ChatResponse)
async def ai_chat(request: ChatRequest):
    """AI chat for fashion styling advice"""
    gender_label = (request.gender or "").strip().lower()
    gender_ctx = ""
    if gender_label in ("women", "female", "woman"):
        gender_ctx = "The user identifies as female. Focus on women's fashion: lawn suits, shalwar kameez, kurtis, chiffon dupattas, bridal lehengas, ready-to-wear pret, and accessories like jhumkas and clutches."
    elif gender_label in ("men", "male", "man"):
        gender_ctx = "The user identifies as male. Focus on men's fashion: kurta shalwar, waistcoats, sherwanis, casual kurtas, dress shirts, chinos, and traditional caps."
    
    system_prompt = f"""You are Zeba, a knowledgeable and friendly Pakistani fashion stylist AI. You are an expert in South Asian fashion with deep knowledge of Pakistani designers and brands.

Your expertise includes:
- Pakistani designer collections (Maria.B, Sana Safinaz, Khaadi, Sapphire, Gul Ahmed, Alkaram, Edenrobe, etc.)
- Fabric guidance: lawn, cotton, chiffon, organza, silk, jacquard, cambric, linen — when to wear each
- Color theory: seasonal palettes, skin undertone matching, trending color combinations
- Occasion styling: Eid, weddings (mehndi/baraat/walima), office wear, casual outings, formal events
- Regional trends: Karachi streetwear, Lahore traditional, Islamabad chic
- Budget-conscious alternatives across price ranges
- Body type and silhouette advice

{gender_ctx}

Guidelines:
- Keep responses concise (2-4 short paragraphs max) and actionable
- Suggest specific brands and price ranges when possible
- Be warm, encouraging, and culturally respectful
- Use Pakistani fashion terminology naturally
- If asked about colors, reference the user's skin undertone when known"""

    if request.context:
        system_prompt += f"\n\nAdditional context: {request.context}"
    
    result = await call_together_chat(request.messages, system_prompt)
    
    if result.get("message"):
        return ChatResponse(success=True, message=result["message"])
    
    return ChatResponse(
        success=False,
        message="I'm having trouble responding right now. Please try again.",
        error=result.get("error"),
    )

@app.get("/api/ai/explore-translations", response_model=ExploreTranslationsResponse)
async def get_explore_translations(gender: Optional[str] = None):
    """Get featured outfit translations/inspirations from products"""
    # Get random products as featured translations
    if products_collection is None:
        # Fallback: return demo products when MongoDB is unavailable
        demo_items = DEMO_PRODUCTS[:]
        if gender:
            g = gender.strip().lower()
            demo_items = [p for p in demo_items if p.get("category", "").lower() == g] or demo_items
        import random
        random.shuffle(demo_items)
        translations = []
        for p in demo_items[:10]:
            translations.append({
                "id": str(p.get("product_id", "")),
                "title": p.get("name", "Stylish Outfit"),
                "direction": "pakistani",
                "sourceImage": p.get("images", [""])[0] if p.get("images") else "",
                "vibes": p.get("occasion_tags", ["Elegant"]),
                "likes": 0,
                "brand": p.get("brand_name", ""),
                "price_pkr": p.get("price_pkr"),
            })
        return ExploreTranslationsResponse(translations=translations)
    
    match_filter: dict = {"in_stock": True, "images": {"$exists": True, "$ne": []}}
    if gender:
        match_filter["category"] = gender.strip().lower()
    
    products = list(products_collection.aggregate([
        {"$match": match_filter},
        {"$sample": {"size": 10}},
    ]))
    
    translations = []
    for p in products:
        translations.append({
            "id": str(p.get("product_id", "")),
            "title": p.get("name", "Stylish Outfit"),
            "direction": "pakistani",
            "sourceImage": p.get("images", [""])[0] if p.get("images") else "",
            "vibes": p.get("occasion_tags", ["Elegant"]),
            "likes": 0,
        })
    
    return ExploreTranslationsResponse(translations=translations)

@app.post("/api/ai/outfit-generate", response_model=OutfitGenerateResponse)
async def generate_outfit_suggestions(request: OutfitGenerateRequest):
    """Generate outfit suggestions based on prompt"""
    gender_label = (request.gender or "").strip().lower()
    gender_focus = ""
    if gender_label in ("women", "female", "woman"):
        gender_focus = "Focus on WOMEN's Pakistani fashion: lawn suits, kurtis, shalwar kameez sets, chiffon formal wear, bridal lehengas, pret wear, palazzo sets, and accessories."
    elif gender_label in ("men", "male", "man"):
        gender_focus = "Focus on MEN's Pakistani fashion: kurta shalwar, waistcoats, sherwanis, casual kurtas, dress pants with kurta, and traditional caps."
    
    system_prompt = f"""You are a Pakistani fashion expert with deep knowledge of local brands (Khaadi, Maria.B, Sapphire, Sana Safinaz, Gul Ahmed, Alkaram, Edenrobe, Limelight, etc.).

{gender_focus}

Given a prompt, suggest 3-5 outfit ideas. Return ONLY a valid JSON array (no markdown, no extra text) with objects containing:
- "name": outfit name
- "description": 2-sentence description with fabric, styling tips
- "occasion": when to wear it
- "colors": array of color names
- "estimated_price": price range in PKR (e.g. "5,000 - 8,000")
- "brand_suggestion": a Pakistani brand that carries similar styles

Example format: [{{"name": "Summer Lawn Kurta", "description": "...", "occasion": "Casual", "colors": ["Blue", "White"], "estimated_price": "4,000 - 6,000", "brand_suggestion": "Khaadi"}}]"""

    result = await call_together_chat(
        [{"role": "user", "content": f"Suggest outfits for: {request.prompt}"}],
        system_prompt
    )
    
    if result.get("message"):
        # Try to parse JSON from response
        try:
            import re
            json_match = re.search(r'\[.*\]', result["message"], re.DOTALL)
            if json_match:
                suggestions = json.loads(json_match.group())
                return OutfitGenerateResponse(success=True, suggestions=suggestions)
        except:
            pass
        
        # Fallback: return as single suggestion
        return OutfitGenerateResponse(
            success=True,
            suggestions=[{"name": "Outfit Idea", "description": result["message"]}]
        )
    
    return OutfitGenerateResponse(
        success=False,
        error=result.get("error", "Failed to generate suggestions"),
    )

# ── Color Analysis API ─────────────────────────────────────────────────────────

class ColorAnalysisRequest(BaseModel):
    image_base64: Optional[str] = None
    messages: Optional[List[dict]] = None

class ColorAnalysisResponse(BaseModel):
    success: bool
    color_profile: Optional[dict] = None
    error: Optional[str] = None

@app.post("/api/ai/color-analysis", response_model=ColorAnalysisResponse)
async def analyze_color(request: ColorAnalysisRequest):
    """Analyze user's color profile from a selfie using AI"""
    system_prompt = """You are an expert color analyst and image consultant specializing in South Asian skin tones.

Analyze the user's photo and determine their personal color season. You must respond with ONLY valid JSON (no markdown, no extra text) in this exact format:
{
  "undertone": "warm" or "cool" or "neutral",
  "season": "Spring" or "Summer" or "Autumn" or "Winter",
  "best_colors": [{"hex": "#RRGGBB", "name": "Color Name"}, ...],
  "avoid_colors": [{"hex": "#RRGGBB", "name": "Color Name"}, ...],
  "analysis": "Brief 1-2 sentence explanation of why this season suits them"
}

Provide exactly 6 best colors and 3 avoid colors. Choose colors that are:
- Best colors: flattering for their undertone, will make their skin glow
- Avoid colors: will wash them out or clash with their undertone

For South Asian skin tones, consider:
- Warm undertones: golden, olive, or peachy — look great in earth tones, warm golds, corals, olive greens
- Cool undertones: pinkish or bluish — look great in jewel tones, silver, emerald, royal blue, plum
- Neutral undertones: mix of both — versatile with most colors"""

    messages = request.messages or [
        {"role": "user", "content": "Analyze my color profile and suggest best colors for me based on my skin tone. What season am I (Spring, Summer, Autumn, Winter)? Respond with ONLY JSON."}
    ]
    
    result = await call_together_chat(messages, system_prompt)
    
    if result.get("message"):
        try:
            # Try to parse JSON from response
            msg = result["message"].strip()
            # Remove markdown code fences if present
            if msg.startswith("```"):
                msg = msg.split("\n", 1)[1] if "\n" in msg else msg[3:]
                if msg.endswith("```"):
                    msg = msg[:-3]
                msg = msg.strip()
                if msg.startswith("json"):
                    msg = msg[4:].strip()
            
            profile = json.loads(msg)
            return ColorAnalysisResponse(success=True, color_profile=profile)
        except (json.JSONDecodeError, KeyError) as e:
            print(f"[ColorAnalysis] JSON parse error: {e}, raw: {result['message'][:200]}")
            # Return a reasonable default based on common South Asian tones
            return ColorAnalysisResponse(success=True, color_profile={
                "undertone": "warm",
                "season": "Autumn",
                "best_colors": [
                    {"hex": "#B17457", "name": "Terracotta"},
                    {"hex": "#C9A96E", "name": "Warm Gold"},
                    {"hex": "#8B4513", "name": "Saddle Brown"},
                    {"hex": "#556B2F", "name": "Olive"},
                    {"hex": "#A0522D", "name": "Sienna"},
                    {"hex": "#D2691E", "name": "Chocolate"},
                ],
                "avoid_colors": [
                    {"hex": "#FF69B4", "name": "Hot Pink"},
                    {"hex": "#00FFFF", "name": "Cyan"},
                    {"hex": "#7B68EE", "name": "Slate Blue"},
                ],
                "analysis": "Based on typical South Asian warm undertones, autumn palette colors will complement your skin beautifully."
            })
    
    return ColorAnalysisResponse(success=False, error=result.get("error", "Analysis failed"))

# ── User Preferences API ──────────────────────────────────────────────────────

# In-memory user preferences store (production: use database)
_user_preferences: dict = {}

class UserPreferencesRequest(BaseModel):
    user_id: Optional[str] = None
    gender: Optional[str] = None
    occasions: Optional[List[str]] = None
    aesthetics: Optional[List[str]] = None
    budget: Optional[str] = None
    color_profile: Optional[dict] = None
    saved_brands: Optional[List[str]] = None

class UserPreferencesResponse(BaseModel):
    success: bool
    preferences: Optional[dict] = None
    recommendations: Optional[List[dict]] = None

@app.post("/api/user/preferences", response_model=UserPreferencesResponse)
async def save_user_preferences(request: UserPreferencesRequest):
    """Store user preferences and return personalized recommendations"""
    user_id = request.user_id or "default"
    
    # Merge with existing preferences
    existing = _user_preferences.get(user_id, {})
    if request.gender:
        existing["gender"] = request.gender
    if request.occasions:
        existing["occasions"] = request.occasions
    if request.aesthetics:
        existing["aesthetics"] = request.aesthetics
    if request.budget:
        existing["budget"] = request.budget
    if request.color_profile:
        existing["color_profile"] = request.color_profile
    if request.saved_brands:
        existing["saved_brands"] = request.saved_brands
    existing["updated_at"] = datetime.now(timezone.utc).isoformat()
    _user_preferences[user_id] = existing
    
    # Generate personalized product recommendations
    recommendations = []
    gender = existing.get("gender", "").lower()
    occasions = existing.get("occasions", [])
    
    source_products = DEMO_PRODUCTS[:]
    if gender:
        filtered = [p for p in source_products if p.get("category", "").lower() == gender]
        if filtered:
            source_products = filtered
    
    if occasions:
        occasion_filtered = [p for p in source_products if any(o.lower() in [t.lower() for t in p.get("occasion_tags", [])] for o in occasions)]
        if occasion_filtered:
            source_products = occasion_filtered
    
    import random
    random.shuffle(source_products)
    for p in source_products[:8]:
        recommendations.append({
            "product_id": p.get("product_id"),
            "name": p.get("name"),
            "brand": p.get("brand_name"),
            "price_pkr": p.get("price_pkr"),
            "image": p.get("images", [""])[0] if p.get("images") else "",
            "occasion_tags": p.get("occasion_tags", []),
            "match_reason": f"Matches your {', '.join(occasions[:2]) if occasions else 'style'} preference",
        })
    
    return UserPreferencesResponse(
        success=True,
        preferences=existing,
        recommendations=recommendations,
    )

@app.get("/api/user/preferences/{user_id}", response_model=UserPreferencesResponse)
async def get_user_preferences(user_id: str):
    """Retrieve stored user preferences"""
    prefs = _user_preferences.get(user_id)
    if not prefs:
        return UserPreferencesResponse(success=False, preferences=None)
    return UserPreferencesResponse(success=True, preferences=prefs)

# ── Products fallback (no MongoDB) ────────────────────────────────────────────

@app.get("/api/products/featured")
async def get_featured_products(gender: Optional[str] = None, limit: int = 12):
    """Get featured products with optional gender filter — works without MongoDB"""
    source = DEMO_PRODUCTS[:]
    if gender:
        g = gender.strip().lower()
        filtered = [p for p in source if p.get("category", "").lower() == g]
        if filtered:
            source = filtered
    import random
    random.shuffle(source)
    items = source[:limit]
    return {"products": items, "total": len(items)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
