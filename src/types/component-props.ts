
import React from 'react';

/**
 * Extends a given Props type with standard HTML props and makes the ref optional
 */
export type ExtendedProps<Props, Element = HTMLElement> = Props & {
  className?: string;
  children?: React.ReactNode;
  ref?: React.Ref<Element>;
};

/**
 * Use this to extend Radix primitives or other components with className and children props
 */
export type WithClassNameAndChildren<T> = T & {
  className?: string;
  children?: React.ReactNode;
};
