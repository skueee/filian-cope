import {
	Body,
	Button,
	Container,
	Head,
	Heading,
	Html,
	Preview,
	Section,
	Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import { Fragment } from "react";

const fontStack =
	"-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const mockData = {
	name: "Filian",
};

SubscriptionConfirmationEmail.PreviewProps = { name: mockData.name };

export default function SubscriptionConfirmationEmail({
	name,
}: {
	name: string;
}) {
	return (
		<Html>
			<Head />
			<Preview>Time to cope: FILIAN trademark got updated!</Preview>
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
						Heya!
						<br />
						Thanks for subscribing to get updates on Filian's trademark.
						<br />
						If you have any feedback, or want some help, feel free to email me!
						I'm mailing this from my "personnal" email, btw.
						<br />
						<br />
						If you ever need to unsuscribe, just click on there:
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export async function renderSubscriptionConfirmationEmail(name: string) {
	const component = <SubscriptionConfirmationEmail data={data} />;
	return {
		html: await render(component),
		text: await render(component, { plainText: true }),
	};
}
