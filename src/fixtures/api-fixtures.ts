import { mergeTests } from '@playwright/test';
import { test as restfulBookerTest } from './restful-booker-fixtures';
import { test as toolshopTest } from './toolshop-fixtures';

export const test = mergeTests(restfulBookerTest, toolshopTest);
export { expect } from '@playwright/test';
