import { Pipe, PipeTransform } from '@angular/core';
import { Product } from '../../core/models/product.model';

@Pipe({
  name: 'uniqueAttribute',
  standalone: true
})
export class UniqueAttributePipe implements PipeTransform {
  transform(products: Product[], attributeKey: string): any[] {
    if (!products || !attributeKey) return [];
    const values = new Set<any>();
    for (const product of products) {
      if (product.product_variants && product.product_variants.length > 0) {
        for (const variant of product.product_variants) {
          if (variant.attributes && variant.attributes[attributeKey] !== undefined) {
            values.add(variant.attributes[attributeKey]);
          }
        }
      }
      if (product.attributes && product.attributes[attributeKey] !== undefined) {
        values.add(product.attributes[attributeKey]);
      }
    }
    return Array.from(values);
  }
}
