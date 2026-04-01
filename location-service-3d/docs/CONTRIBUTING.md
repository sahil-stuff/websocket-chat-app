# Contributing Guide

## Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Test thoroughly
5. Commit with clear messages
6. Push to your fork
7. Open a Pull Request

## Code Standards

### JavaScript/React

- Use ES6+ features
- Functional components with hooks
- PropTypes for type checking
- ESLint for code quality
- Prettier for formatting

### Naming Conventions

- Components: PascalCase (`MapView.jsx`)
- Functions: camelCase (`calculateDistance`)
- Constants: UPPER_SNAKE_CASE (`API_URL`)
- Files: kebab-case or PascalCase

### File Organization

```
src/
├── components/     # React components
│   ├── landing/   # Landing page components
│   ├── map/       # Map-related components
│   ├── ui/        # Reusable UI components
│   └── controls/  # Control components
├── services/      # API clients, engines
├── utils/         # Helper functions
├── hooks/         # Custom React hooks
└── styles/        # Global styles
```

## Testing

### Backend Tests

```bash
cd backend
npm test
```

### Frontend Tests

```bash
cd frontend
npm test
```

### Manual Testing Checklist

- [ ] Landing page loads correctly
- [ ] 3D map initializes without errors
- [ ] Markers render correctly
- [ ] Camera controls work smoothly
- [ ] API calls succeed
- [ ] WebSocket connects
- [ ] Real-time updates work
- [ ] Responsive on mobile/tablet/desktop
- [ ] No console errors
- [ ] Performance is acceptable (60 FPS)

## Pull Request Guidelines

### PR Title Format

```
[Type] Brief description

Types:
- feat: New feature
- fix: Bug fix
- docs: Documentation
- style: Formatting, missing semicolons
- refactor: Code restructuring
- perf: Performance improvement
- test: Adding tests
- chore: Maintenance
```

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Backend tests pass
- [ ] Frontend tests pass
- [ ] Manual testing completed
- [ ] Performance tested

## Screenshots
(if applicable)

## Checklist
- [ ] Code follows project standards
- [ ] Self-review completed
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No console errors
```

## Architecture Decisions

When making significant architectural changes:

1. Open an issue first to discuss
2. Explain the problem and proposed solution
3. Consider backwards compatibility
4. Document the decision
5. Update relevant docs

## Performance Guidelines

### Frontend

- Keep components small and focused
- Use React.memo for expensive components
- Lazy load routes and heavy components
- Optimize Three.js rendering (see RENDERING.md)
- Profile with React DevTools

### Backend

- Keep controllers thin (< 15 lines)
- Business logic in services
- Use database indexes
- Cache frequently accessed data
- Profile with Node.js profiler

## Security

- Never commit secrets or API keys
- Validate all user input
- Use parameterized queries
- Implement rate limiting
- Follow OWASP guidelines

## Documentation

Update docs when:
- Adding new features
- Changing APIs
- Modifying architecture
- Adding dependencies
- Changing deployment process

## Questions?

Open an issue or discussion on GitHub.
