// File that stores functions for random things and random sentences/words library

export function randomFromArray<T>(content: T[]): T {
	return content[Math.floor(Math.random() * content.length)];
}

export const salutations = [
	"Hello",
	"Howdy",
	"Hi",
	"Hey",
	"Bonjour",
	"Salutations",
	"Heya",
	"Hey there",
];
