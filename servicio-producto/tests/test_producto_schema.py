import unittest

from pydantic import ValidationError

from schemas.producto import ProductoCreate, ProductoUpdate


class ProductoSchemaTests(unittest.TestCase):
    def test_create_requires_all_fields(self):
        with self.assertRaises(ValidationError):
            ProductoCreate(nombre="Teclado", precio=20, stock=5)

    def test_create_rejects_negative_price(self):
        with self.assertRaises(ValidationError):
            ProductoCreate(nombre="Teclado", descripcion="USB", precio=-1, stock=5)

    def test_create_rejects_invalid_stock(self):
        with self.assertRaises(ValidationError):
            ProductoCreate(nombre="Teclado", descripcion="USB", precio=20, stock=1.5)

    def test_create_rejects_blank_text(self):
        with self.assertRaises(ValidationError):
            ProductoCreate(nombre="  ", descripcion="USB", precio=20, stock=5)

    def test_update_accepts_a_valid_partial_change(self):
        product = ProductoUpdate(precio=12.5)
        self.assertEqual(product.model_dump(exclude_unset=True), {"precio": 12.5})

    def test_update_rejects_null_and_negative_values(self):
        for update in ({"stock": None}, {"precio": -1}, {"stock": -1}):
            with self.subTest(update=update):
                with self.assertRaises(ValidationError):
                    ProductoUpdate(**update)


if __name__ == "__main__":
    unittest.main()
