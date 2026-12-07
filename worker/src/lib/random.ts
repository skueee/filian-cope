// File that stores functions for random things and random sentences/words library

export function randomFromArray(content: any[]) {
	return content[Math.floor(Math.random() * content.length)]
}
