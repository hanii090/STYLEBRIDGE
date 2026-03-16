"""Tests for _fetch_products_by_category.

The function now uses a single or_() call combining category + subcategory
instead of two separate in_() calls:
  sb.table('products').select('*').or_(or_condition).limit(300).execute()
"""
import pytest
from unittest.mock import MagicMock, patch
import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

import server


def _make_chained_sb(data):
    """Build a fluent mock: table().select().or_().limit().execute()"""
    mock_sb = MagicMock()
    chain = mock_sb.table.return_value.select.return_value.or_.return_value.limit.return_value
    chain.execute.return_value = MagicMock(data=data)
    return mock_sb


def test_fetch_products_by_category():
    mock_sb = _make_chained_sb([
        {'id': 'p1', 'name': 'P1', 'category': 'Tops'},
        {'id': 'p2', 'name': 'P2', 'category': 'Tops'},
        {'id': 'p3', 'name': 'P3', 'subcategory': 'Tops'},
        {'id': 'p4', 'name': 'P4', 'subcategory': 'Tops'},
    ])

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], ['p4'])

        # p4 is excluded. So we should get p1, p2, p3
        assert len(products) == 3
        ids = [p['id'] for p in products]
        assert 'p1' in ids
        assert 'p2' in ids
        assert 'p3' in ids
        assert 'p4' not in ids

        # Verify the mock chain calls
        mock_sb.table.assert_called_with('products')


def test_fetch_products_deduplicates():
    """Products appearing twice (same id) should only appear once."""
    mock_sb = _make_chained_sb([
        {'id': 'p1', 'name': 'P1', 'category': 'Tops'},
        {'id': 'p1', 'name': 'P1', 'category': 'Tops'},  # duplicate
    ])

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], [])
        assert len(products) == 1


def test_fetch_products_empty_results():
    mock_sb = _make_chained_sb(None)  # Sometimes returns None instead of []

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], [])
        assert len(products) == 0


def test_fetch_products_all_excluded():
    mock_sb = _make_chained_sb([
        {'id': 'p1', 'name': 'P1', 'category': 'Tops'},
        {'id': 'p2', 'name': 'P2', 'subcategory': 'Tops'},
    ])

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], ['p1', 'p2'])
        assert len(products) == 0


if __name__ == '__main__':
    pytest.main([__file__])
