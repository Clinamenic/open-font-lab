# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## 0.2.0 - 2025-12-01

### Added

- **Font Family Variant Standardization**: Comprehensive refactoring to standardize font family and variant terminology throughout the codebase
- **Variant-Based Architecture**: Migrated from "styles" to "variants" terminology, where variants represent unique weight/style combinations
- **Enhanced Type System**: Updated font type definitions to support variant-based structure with improved type safety
- **Migration Script**: Added migration utility script for font variant standardization

### Changed

- **Font Data Structure**: Updated all font JSON files (Avara, Barber, DanhDa, Finesse, Patriot, Westgate) to use variant-based structure
- **Font Manifest**: Refactored manifest to use variant names instead of full variant objects for lightweight browsing
- **Component Updates**: Updated FontCard, FontPreview, and FilterPanel components to work with new variant structure
- **Service Layer**: Enhanced font loader services to handle variant-based font loading
- **CSS Generator**: Updated CSS generator to work with standardized variant structure
- **Utility Functions**: Enhanced font utility functions for variant handling and style mapping

### Technical Improvements

- **Terminology Consistency**: Standardized use of "Font Family" and "Variants" throughout UI and codebase
- **Data Architecture**: Separated variants and formats as distinct dimensions in font data structure
- **Type Safety**: Improved TypeScript types for font variants and family structures

**Commit Reference**: 375fdc5

## 0.1.0 - 2025-01-11

### Added

- Initial release of Open Font Lab
- Complete React 18 application with TypeScript and Vite build system
- Font browser interface with search and filtering capabilities
- Font preview component with customizable sample text and font size
- Tag-based filtering system with "any" and "all" modes
- Modular font data architecture with lightweight manifest and lazy loading
- Font loader service with caching support
- CSS snippet generator for easy font integration
- Support for 6 OFL-licensed fonts (Avara, Barber Complete, DanhDa, Finesse Flair, Patriot, Westgate)
- Font weight and style normalization utilities
- Responsive layout with modern CSS architecture
- Semantic styling approach with design tokens
- SAWA Framework compliance with proper doap.json and index.html metadata
- Font upload and indexing workflow via Arweave
- Architecture documentation for font index system

### Technical Details

- Initial version 0.1.0 (refs 136bd90)
- Build system configured with Vite and TypeScript
- Development workflow established with git integration
- Modular data structure supporting scalable font library growth
