import {
	Body,
	Container,
	Head,
	Html,
	Preview,
	Text,
	Button,
} from "@react-email/components";
import { render } from "@react-email/render";
import { randomFromArray, salutations } from "../lib/random";

const fontStack =
	"-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const mockData = {
	name: "Filian",
	id: "nevergonnagive",
};

SubscriptionConfirmationEmail.PreviewProps = {
	name: mockData.name,
	id: mockData.id,
};

export default function SubscriptionConfirmationEmail({
	name, // eslint-disable-line @typescript-eslint/no-unused-vars
	id,
}: {
	name: string;
	id: string;
}) {
	return (
		<Html>
			<Head />
			<Preview>Thanks for subscribing to the updates!</Preview>
			<Body
				style={{
					backgroundColor: "#f5f5f5",
					fontFamily: fontStack,
					margin: 0,
					padding: 0,
				}}
			>
				<Container>
					<Text style={{ fontSize: 15 }}>
						{randomFromArray(salutations)},
						<br />
						Thanks for subscribing to get updates on Filian's trademark.
						<br />
						If you have any feedback, or want some help, feel free to email me!
						I'm mailing this from my "personnal" email, btw.
						<br />
						<br />
						If you ever need to unsuscribe, just click on there:
					</Text>
					<Button href={`https://cope.skue.dev/unsubscribe/${id}`}>
						Unsubscribe
					</Button>
				</Container>
			</Body>
		</Html>
	);
}

export async function renderSubscriptionConfirmationEmail(
	name: string,
	id: string,
) {
	const component = <SubscriptionConfirmationEmail name={name} id={id} />;
	return {
		html: await render(component),
		text: await render(component, { plainText: true }),
	};
}
