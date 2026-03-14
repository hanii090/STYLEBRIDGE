import pytest
from unittest.mock import MagicMock, patch
import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

import server

def test_fetch_products_by_category():
    # Setup mock supabase
    mock_sb = MagicMock()

    # Mock chain: sb.table('products').select('*').in_(field, cat_terms).limit(300).execute()
    # The chain logic is table().select().in_().limit().execute()
    # We need to correctly mock each step returned by the previous one.
    mock_table = MagicMock()
    mock_select = MagicMock()
    mock_in = MagicMock()
    mock_limit = MagicMock()

    mock_sb.table.return_value = mock_table
    mock_table.select.return_value = mock_select
    mock_select.in_.return_value = mock_in
    mock_in.limit.return_value = mock_limit

    # We will be called twice (for 'category' and 'subcategory')
    mock_limit.execute.side_effect = [
        MagicMock(data=[
            {'id': 'p1', 'name': 'P1', 'category': 'Tops'},
            {'id': 'p2', 'name': 'P2', 'category': 'Tops'},
        ]),
        MagicMock(data=[
            {'id': 'p2', 'name': 'P2', 'subcategory': 'Tops'}, # duplicate id
            {'id': 'p3', 'name': 'P3', 'subcategory': 'Tops'},
            {'id': 'p4', 'name': 'P4', 'subcategory': 'Tops'},
        ])
    ]

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], ['p4'])

        # p4 is excluded, p2 is duplicate. So we should get p1, p2, p3
        assert len(products) == 3
        ids = [p['id'] for p in products]
        assert 'p1' in ids
        assert 'p2' in ids
        assert 'p3' in ids
        assert 'p4' not in ids

        # Verify the mock chain calls
        mock_sb.table.assert_called_with('products')
        assert mock_select.in_.call_count == 2

        call_args_list = mock_select.in_.call_args_list
        assert call_args_list[0][0] == ('category', ['Tops'])
        assert call_args_list[1][0] == ('subcategory', ['Tops'])

def test_fetch_products_empty_results():
    mock_sb = MagicMock()
    mock_table = MagicMock()
    mock_select = MagicMock()
    mock_in = MagicMock()
    mock_limit = MagicMock()

    mock_sb.table.return_value = mock_table
    mock_table.select.return_value = mock_select
    mock_select.in_.return_value = mock_in
    mock_in.limit.return_value = mock_limit

    # Simulate both queries returning no data
    mock_limit.execute.side_effect = [
        MagicMock(data=None), # Sometimes returns None instead of []
        MagicMock(data=[]),
    ]

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], [])
        assert len(products) == 0


def test_fetch_products_all_excluded():
    mock_sb = MagicMock()
    mock_table = MagicMock()
    mock_select = MagicMock()
    mock_in = MagicMock()
    mock_limit = MagicMock()

    mock_sb.table.return_value = mock_table
    mock_table.select.return_value = mock_select
    mock_select.in_.return_value = mock_in
    mock_in.limit.return_value = mock_limit

    mock_limit.execute.side_effect = [
        MagicMock(data=[
            {'id': 'p1', 'name': 'P1', 'category': 'Tops'},
        ]),
        MagicMock(data=[
            {'id': 'p2', 'name': 'P2', 'subcategory': 'Tops'},
        ])
    ]

    with patch('server.get_supabase', return_value=mock_sb):
        products = server._fetch_products_by_category(['Tops'], ['p1', 'p2'])
        assert len(products) == 0

if __name__ == '__main__':
    pytest.main([__file__])
